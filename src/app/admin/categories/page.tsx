"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CategoryItem } from "@/app/_types/blog";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        const data = (await res.json()) as CategoryItem[];
        if (!cancelled) {
          setCategories(data);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? `カテゴリの取得に失敗しました: ${cause.message}`
              : "カテゴリの取得に失敗しました。",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (category: CategoryItem) => {
    const postCount = category._count?.posts ?? 0;
    const message =
      postCount > 0
        ? `カテゴリ「${category.name}」を削除しますか？\n（${postCount}件の記事からこのカテゴリが外れます）`
        : `カテゴリ「${category.name}」を削除しますか？`;

    if (!window.confirm(message)) return;

    setDeletingId(category.id);
    try {
      const res = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
    } catch (cause) {
      window.alert(
        cause instanceof Error
          ? `カテゴリの削除に失敗しました。\n${cause.message}`
          : "カテゴリの削除に失敗しました。",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-slate-900">カテゴリ管理</h1>
          <p className="mt-1 text-sm text-slate-500">
            登録済みカテゴリ: {loading ? "-" : `${categories.length}件`}
          </p>
        </div>
        <Link
          href="/admin/categories/new"
          className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          ＋ カテゴリを新規作成
        </Link>
      </div>

      {loading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
          読み込み中...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100"
          >
            再読み込み
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">カテゴリはまだ作成されていません。</p>
          <Link
            href="/admin/categories/new"
            className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            最初のカテゴリを作成する →
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
          {categories.map((category) => {
            const postCount = category._count?.posts ?? 0;
            const isDeleting = deletingId === category.id;

            return (
              <li
                key={category.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/categories/${category.id}`}
                      className="truncate text-base font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                    >
                      {category.name}
                    </Link>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      記事 {postCount}件
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    作成日: {formatDate(category.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/admin/categories/${category.id}`}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    編集
                  </Link>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => void handleDelete(category)}
                    className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isDeleting ? "削除中..." : "削除"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
