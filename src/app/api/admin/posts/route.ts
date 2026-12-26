import { postSchema } from "@/app/_lib/schemas";
import { prisma } from "@/lib/prisma";
import { NextResponse, type NextRequest } from "next/server";

// [POST] /api/admin/posts 投稿記事の作成
export const POST = async (req: NextRequest) => {
  try {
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
        { error: "指定されたカテゴリのいくつかが存在しません。" },
        { status: 400 },
      );
    }

    const post = await prisma.post.create({
      data: {
        title,
        content,
        coverImageURL,
        categories: {
          create: categoryIds.map((categoryId) => ({ categoryId })),
        },
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "リクエスト形式が不正です。" },
        { status: 400 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の作成に失敗しました。" },
      { status: 500 },
    );
  }
};
