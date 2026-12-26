import { categorySchema } from "@/app/_lib/schemas";
import { prisma } from "@/lib/prisma";
import { getPrismaErrorCode } from "@/lib/prismaError";
import { NextResponse, type NextRequest } from "next/server";

// [POST] /api/admin/categories カテゴリの作成
export const POST = async (req: NextRequest) => {
  try {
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

    const category = await prisma.category.create({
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
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        { error: "同じ名前のカテゴリが既に存在します。" },
        { status: 409 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "カテゴリの作成に失敗しました。" },
      { status: 500 },
    );
  }
};
