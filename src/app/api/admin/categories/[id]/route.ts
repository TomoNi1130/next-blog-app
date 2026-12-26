import { categorySchema } from "@/app/_lib/schemas";
import { prisma } from "@/lib/prisma";
import { getPrismaErrorCode } from "@/lib/prismaError";
import { NextResponse, type NextRequest } from "next/server";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

// [PUT] /api/admin/categories/[id] カテゴリの名前を変更
export const PUT = async (req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const rawBody: unknown = await req.json();
    const parsed = categorySchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "入力内容を確認してください。";
      return NextResponse.json(
        { error: firstError, issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const category = await prisma.category.update({
      where: { id },
      data: { name: parsed.data.name },
    });
    return NextResponse.json(category);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "リクエスト形式が不正です。" },
        { status: 400 },
      );
    }
    const code = getPrismaErrorCode(error);
    if (code === "P2025") {
      return NextResponse.json(
        { error: "指定されたカテゴリが見つかりません。" },
        { status: 404 },
      );
    }
    if (code === "P2002") {
      return NextResponse.json(
        { error: "同じ名前のカテゴリが既に存在します。" },
        { status: 409 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "カテゴリの名前変更に失敗しました。" },
      { status: 500 },
    );
  }
};

// [DELETE] /api/admin/categories/[id] カテゴリの削除
export const DELETE = async (_req: NextRequest, routeParams: RouteParams) => {
  try {
    const { id } = await routeParams.params;
    const category = await prisma.category.delete({
      where: { id },
    });
    return NextResponse.json({
      msg: `「${category.name}」を削除しました。`,
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { error: "指定されたカテゴリが見つかりません。" },
        { status: 404 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "カテゴリの削除に失敗しました。" },
      { status: 500 },
    );
  }
};
