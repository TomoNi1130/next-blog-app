import { prisma } from "@/lib/prisma";
import { NextResponse, type NextRequest } from "next/server";

type RouteParams = { params: Promise<{ id: string }> };
type RequestBody = {
  title: string;
  content: string;
  coverImageURL: string;
  categoryIds: string[];
};

// [PUT] /api/admin/posts/[id] 投稿記事の更新
export const PUT = async (req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const body = (await req.json()) as RequestBody;
    const title = body.title?.trim();
    const content = body.content?.trim();
    const coverImageURL = body.coverImageURL?.trim();
    const categoryIds = Array.isArray(body.categoryIds) ? [...new Set(body.categoryIds)] : [];

    if (!title || !content || !coverImageURL) {
      return NextResponse.json(
        { error: "タイトル、本文、カバー画像URLを入力してください" },
        { status: 400 },
      );
    }

    const categories = await prisma.category.findMany({ where: { id: { in: categoryIds } }, select: { id: true } });
    if (categories.length !== categoryIds.length) {
      return NextResponse.json({ error: "指定されたカテゴリが存在しません" }, { status: 400 });
    }

    const post = await prisma.$transaction(async (tx) => {
      await tx.post.update({
        where: { id },
        data: { title, content, coverImageURL },
      });
      await tx.postCategory.deleteMany({ where: { postId: id } });
      if (categoryIds.length > 0) {
        await tx.postCategory.createMany({
          data: categoryIds.map((categoryId) => ({ postId: id, categoryId })),
        });
      }
      return tx.post.findUniqueOrThrow({ where: { id } });
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の更新に失敗しました" },
      { status: 500 },
    );
  }
};

// [DELETE] /api/admin/posts/[id] 投稿記事の削除
export const DELETE = async (_req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const post = await prisma.post.delete({ where: { id } });
    return NextResponse.json({ msg: `「${post.title}」を削除しました。` });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の削除に失敗しました" },
      { status: 500 },
    );
  }
};
