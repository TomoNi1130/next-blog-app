import { prisma } from "@/lib/prisma";
import { NextResponse, type NextRequest } from "next/server";

type RouteParams = { params: Promise<{ id: string }> };

// [GET] /api/posts/[id] 投稿記事 (単体) の取得
export const GET = async (_req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const post = await prisma.post.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        content: true,
        coverImageURL: true,
        createdAt: true,
        updatedAt: true,
        categories: {
          select: {
            category: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "投稿記事が見つかりません" }, { status: 404 });
    }
    return NextResponse.json(post);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の取得に失敗しました" },
      { status: 500 },
    );
  }
};
