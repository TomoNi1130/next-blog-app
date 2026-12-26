"use client";

import ConfirmDialog from "@/app/_components/ConfirmDialog";
import { setFlashToast } from "@/app/_components/Toast";
import type { PostFormValues } from "@/app/_lib/schemas";
import type { CategoryItem, PostDetail } from "@/app/_types/blog";
import PostEditor from "@/app/admin/posts/_components/PostEditor";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [initialValues, setInitialValues] = useState<PostFormValues | null>(
    null,
  );
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [postMeta, setPostMeta] = useState<{
    createdAt: string;
    updatedAt?: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [postRes, catRes] = await Promise.all([
          fetch(`/api/posts/${encodeURIComponent(id)}`, { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);

        if (postRes.status === 404) {
          throw new Error("指定された投稿記事は見つかりませんでした。");
        }
        if (!postRes.ok) {
          throw new Error(
            `投稿記事の取得に失敗しました (${postRes.status}: ${postRes.statusText})`,
          );
        }
        if (!catRes.ok) {
          throw new Error(
            `カテゴリの取得に失敗しました (${catRes.status}: ${catRes.statusText})`,
          );
        }

        const post = (await postRes.json()) as PostDetail;
        const categoryList = (await catRes.json()) as CategoryItem[];

        if (!cancelled) {
          const orderedCategoryIds = categoryList
            .filter((cat) =>
              post.categories.some(({ category }) => category.id === cat.id),
            )
            .map((cat) => cat.id);

          setInitialValues({
            title: post.title,
            content: post.content,
            coverImageURL: post.coverImageURL,
            categoryIds: orderedCategoryIds,
          });
          setPostMeta({
            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
          });
          setCategories(categoryList);
          setLoadError(null);
        }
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
  }, [id]);

  const handleSubmit = async (values: PostFormValues) => {
    setSubmitError(null);

    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: "PUT",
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
        text: `記事「${values.title}」を更新しました。`,
      });
      router.push("/admin/posts");
      router.refresh();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "投稿記事の更新に失敗しました。",
      );
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `${res.status}: ${res.statusText}`);
      }
      setFlashToast({
        type: "success",
        text: `記事「${initialValues?.title ?? ""}」を削除しました。`,
      });
      router.replace("/admin/posts");
      router.refresh();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? `投稿記事の削除に失敗しました: ${cause.message}`
          : "投稿記事の削除に失敗しました。",
      );
      setConfirmDeleteOpen(false);
      setIsDeleting(false);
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

  if (loadError || !initialValues) {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-4 p-6">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {loadError ?? "データの読み込みに失敗しました。"}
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
    <>
      <PostEditor
        mode="edit"
        initialValues={initialValues}
        categories={categories}
        submitLabel="変更を保存"
        submitError={submitError}
        postId={id}
        postMeta={postMeta}
        isDeleting={isDeleting}
        onSubmit={handleSubmit}
        onDeleteRequest={() => setConfirmDeleteOpen(true)}
        onClearError={() => setSubmitError(null)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="投稿記事を削除しますか？"
        description={`記事「${initialValues.title}」を削除します。この操作は取り消せません。`}
        confirmLabel="削除する"
        busy={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
