"use client";

import { setFlashToast } from "@/app/_components/Toast";
import { TITLE_MAX_LENGTH, type PostFormValues } from "@/app/_lib/schemas";
import type { CategoryItem, PostDetail } from "@/app/_types/blog";
import PostEditor from "@/app/admin/posts/_components/PostEditor";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const COPY_SUFFIX = "（コピー）";

const EMPTY_VALUES: PostFormValues = {
  title: "",
  content: "",
  coverImageURL: "",
  categoryIds: [],
};

const buildDuplicatedTitle = (originalTitle: string): string => {
  const maxBaseLength = TITLE_MAX_LENGTH - COPY_SUFFIX.length;
  const base =
    originalTitle.length > maxBaseLength
      ? originalTitle.slice(0, maxBaseLength)
      : originalTitle;
  return `${base}${COPY_SUFFIX}`;
};

function NewPostContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sourcePostId = searchParams.get("from");

  const [initialValues, setInitialValues] =
    useState<PostFormValues>(EMPTY_VALUES);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [sourceTitle, setSourceTitle] = useState<string | null>(null);
  const [sourceWarning, setSourceWarning] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const categoriesPromise = fetch("/api/categories", {
          cache: "no-store",
        });
        const sourcePromise = sourcePostId
          ? fetch(`/api/posts/${encodeURIComponent(sourcePostId)}`, {
              cache: "no-store",
            })
          : null;

        const [catRes, postRes] = await Promise.all([
          categoriesPromise,
          sourcePromise,
        ]);

        if (!catRes.ok) {
          throw new Error(
            `カテゴリの取得に失敗しました (${catRes.status}: ${catRes.statusText})`,
          );
        }

        const categoryList = (await catRes.json()) as CategoryItem[];
        if (cancelled) return;

        setCategories(categoryList);

        if (postRes) {
          if (postRes.ok) {
            const sourcePost = (await postRes.json()) as PostDetail;
            if (cancelled) return;

            const orderedCategoryIds = categoryList
              .filter((cat) =>
                sourcePost.categories.some(
                  ({ category }) => category.id === cat.id,
                ),
              )
              .map((cat) => cat.id);

            setInitialValues({
              title: buildDuplicatedTitle(sourcePost.title),
              content: sourcePost.content,
              coverImageURL: sourcePost.coverImageURL,
              categoryIds: orderedCategoryIds,
            });
            setSourceTitle(sourcePost.title);
            setSourceWarning(null);
          } else {
            setInitialValues(EMPTY_VALUES);
            setSourceTitle(null);
            setSourceWarning(
              "複製元の記事が見つからなかったため、空のフォームを開きました。",
            );
          }
        } else {
          setInitialValues(EMPTY_VALUES);
          setSourceTitle(null);
          setSourceWarning(null);
        }

        setLoadError(null);
      } catch (cause) {
        if (!cancelled) {
          setLoadError(
            cause instanceof Error
              ? cause.message
              : "データの読み込みに失敗しました。",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [sourcePostId]);

  const handleSubmit = async (values: PostFormValues) => {
    setSubmitError(null);

    try {
      const res = await fetch("/api/admin/posts", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `${res.status}: ${res.statusText}`);
      }

      setFlashToast({
        type: "success",
        text: `記事「${values.title}」を作成しました。`,
      });
      router.push("/admin/posts");
      router.refresh();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "投稿記事の作成に失敗しました。",
      );
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-4xl p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
          読み込み中...
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-4 p-6">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {loadError}
        </div>
        <Link
          href="/admin/posts"
          className="inline-block text-sm font-semibold text-indigo-600 hover:underline"
        >
          ← 投稿記事管理へ戻る
        </Link>
      </main>
    );
  }

  return (
    <PostEditor
      mode="create"
      initialValues={initialValues}
      categories={categories}
      submitLabel="記事を投稿"
      submitError={submitError}
      bannerMessage={sourceWarning}
      sourceNote={
        sourceTitle ? `「${sourceTitle}」の内容をもとに作成しています` : null
      }
      onSubmit={handleSubmit}
      onClearError={() => setSubmitError(null)}
    />
  );
}

export default function NewPostPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl p-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
            読み込み中...
          </div>
        </main>
      }
    >
      <NewPostContent />
    </Suspense>
  );
}
