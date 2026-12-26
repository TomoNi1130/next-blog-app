"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CategoryItem, PostDetail } from "@/app/_types/blog";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [coverImageURL, setCoverImageURL] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          setTitle(post.title);
          setContent(post.content);
          setCoverImageURL(post.coverImageURL);
          setSelectedIds(post.categories.map(({ category }) => category.id));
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

  const toggleCategory = (categoryId: string) => {
    setSelectedIds((current) =>
      current.includes(categoryId)
        ? current.filter((value) => value !== categoryId)
        : [...current, categoryId],
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!title.trim() || !content.trim() || !coverImageURL.trim()) {
      setSubmitError("タイトル・本文・カバー画像URLをすべて入力してください。");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: "PUT",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          coverImageURL: coverImageURL.trim(),
          categoryIds: selectedIds,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `${res.status}: ${res.statusText}`);
      }

      router.push("/admin/posts");
      router.refresh();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "投稿記事の更新に失敗しました。",
      );
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`投稿記事「${title}」を本当に削除しますか？`)) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      router.replace("/admin/posts");
      router.refresh();
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? `投稿記事の削除に失敗しました: ${cause.message}`
          : "投稿記事の削除に失敗しました。",
      );
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main>
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
          読み込み中...
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="space-y-4">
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
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/posts"
            className="text-sm font-medium text-slate-500 hover:text-indigo-600 hover:underline"
          >
            ← 投稿記事管理へ戻る
          </Link>
          <h1 className="text-slate-900">投稿記事の編集・削除</h1>
        </div>
        <Link
          href={`/posts/${id}`}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          公開ページを見る
        </Link>
      </div>

      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="rounded-lg bg-white px-6 py-4 text-sm font-semibold text-slate-700 shadow-lg">
            処理中...
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-xs ${
          isSubmitting ? "opacity-60" : ""
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="title" className="text-sm font-bold text-slate-800">
              タイトル
            </label>
            <span className="text-xs text-slate-400">{title.length}文字</span>
          </div>
          <input
            id="title"
            name="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="記事のタイトルを入力してください"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="content" className="text-sm font-bold text-slate-800">
              本文（HTML可）
            </label>
            <span className="text-xs text-slate-400">{content.length}文字</span>
          </div>
          <textarea
            id="content"
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="本文を入力してください"
            className="h-56 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            required
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="coverImageURL"
            className="block text-sm font-bold text-slate-800"
          >
            カバー画像 URL
          </label>
          <input
            id="coverImageURL"
            name="coverImageURL"
            type="url"
            value={coverImageURL}
            onChange={(e) => setCoverImageURL(e.target.value)}
            placeholder="https://example.com/image.jpg"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            required
          />
          {coverImageURL.trim() && (
            <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-2">
              <p className="mb-1.5 text-xs font-medium text-slate-500">
                画像プレビュー
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImageURL}
                alt="カバー画像のプレビュー"
                className="max-h-48 w-full rounded object-cover"
              />
            </div>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-slate-800">カテゴリ</legend>
          {categories.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const checked = selectedIds.includes(category.id);
                return (
                  <label
                    key={category.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                      checked
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(category.id)}
                      className="accent-indigo-600"
                    />
                    <span>{category.name}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              選択可能なカテゴリがありません。
            </p>
          )}
        </fieldset>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleDelete()}
            className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            この記事を削除
          </button>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/admin/posts"
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              キャンセル
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-md bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              変更を保存
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
