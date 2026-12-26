import { postSchema } from "@/app/_lib/schemas";
import { prisma } from "@/lib/prisma";
import { getPrismaErrorCode } from "@/lib/prismaError";
import { NextResponse, type NextRequest } from "next/server";

type RouteParams = { params: Promise<{ id: string }> };

// [PUT] /api/admin/posts/[id] 投稿記事の更新
export const PUT = async (req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const rawBody: unknown = await req.json();
    const normalized =
      typeof rawBody === "object" && rawBody !== null
        ? {
            ...(rawBody as Record<string, unknown>),
            categoryIds: Array.isArray(
              (rawBody as Record<string, unknown>).categoryIds,
            )
              ? (rawBody as Record<string, unknown>).categoryIds
              : [],
          }
        : rawBody;

    const parsed = postSchema.safeParse(normalized);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "入力内容を確認してください。";
      return NextResponse.json(
        { error: firstError, issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { title, content, coverImageURL } = parsed.data;
    const categoryIds = [...new Set(parsed.data.categoryIds)];

    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true },
    });
    if (categories.length !== categoryIds.length) {
      return NextResponse.json(
        { error: "指定されたカテゴリが存在しません。" },
        { status: 400 },
      );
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
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "リクエスト形式が不正です。" },
        { status: 400 },
      );
    }
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "指定された投稿記事が見つかりません。" },
        { status: 404 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の更新に失敗しました。" },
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
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "指定された投稿記事が見つかりません。" },
        { status: 404 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の削除に失敗しました。" },
      { status: 500 },
    );
  }
};
