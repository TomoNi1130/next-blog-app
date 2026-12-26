"use client";

import Toast, {
  consumeFlashToast,
  type ToastMessage,
} from "@/app/_components/Toast";
import { formatDate } from "@/app/_lib/format";
import type { CategoryItem } from "@/app/_types/blog";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type SortKey = "newest" | "oldest" | "posts_desc" | "name_asc";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const flash = consumeFlashToast();
      if (flash) {
        setToast(flash);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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

  const filteredCategories = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const list = keyword
      ? categories.filter((category) =>
          category.name.toLowerCase().includes(keyword),
        )
      : [...categories];

    list.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "posts_desc": {
          const diff = (b._count?.posts ?? 0) - (a._count?.posts ?? 0);
          return diff !== 0 ? diff : a.name.localeCompare(b.name, "ja");
        }
        case "name_asc":
          return a.name.localeCompare(b.name, "ja");
        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    return list;
  }, [categories, query, sortBy]);

  const isFiltered = query.trim() !== "";

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <main className="space-y-5 pb-20">
      <div>
        <h1 className="text-slate-900">カテゴリ管理</h1>
        <p className="mt-1 text-sm text-slate-500">
          登録済みカテゴリ: {loading ? "-" : `${categories.length}件`}
        </p>
      </div>

      {!loading && !error && categories.length > 0 && (
        <section
          aria-label="カテゴリの絞り込みと並べ替え"
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="category-search" className="sr-only">
                カテゴリ名で検索
              </label>
              <input
                id="category-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="カテゴリ名で検索"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="category-sort"
                className="shrink-0 text-xs font-semibold text-slate-600"
              >
                並び順
              </label>
              <select
                id="category-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none sm:w-auto"
              >
                <option value="newest">作成日が新しい順</option>
                <option value="oldest">作成日が古い順</option>
                <option value="posts_desc">記事数が多い順</option>
                <option value="name_asc">名前順</option>
              </select>
            </div>
          </div>

          {isFiltered && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <span>
                全{categories.length}件中 {filteredCategories.length}件を表示
              </span>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="cursor-pointer font-semibold text-indigo-600 hover:underline"
              >
                検索条件をクリア
              </button>
            </div>
          )}
        </section>
      )}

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
            className="cursor-pointer rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100"
          >
            再読み込み
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            カテゴリはまだ作成されていません。
          </p>
          <Link
            href="/admin/categories/new"
            className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            最初のカテゴリを作成する →
          </Link>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            「{query.trim()}」に一致するカテゴリは見つかりませんでした。
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-3 cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            検索条件をクリア
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
          {filteredCategories.map((category) => {
            const postCount = category._count?.posts ?? 0;

            return (
              <li
                key={category.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/categories/${category.id}`}
                      className="truncate text-base font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                    >
                      {category.name}
                    </Link>
                    {postCount > 0 ? (
                      <Link
                        href={`/admin/posts?category=${encodeURIComponent(category.id)}`}
                        title={`「${category.name}」の記事一覧を見る`}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        記事 {postCount}件
                      </Link>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-400">
                        記事 0件
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    作成日: {formatDate(category.createdAt)}
                  </p>
                </div>

                <Link
                  href={`/admin/categories/${category.id}`}
                  aria-label={`カテゴリ「${category.name}」を編集`}
                  title="編集"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M21.731 2.269a2.625 2.625 0 0 0-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 0 0 0-3.712ZM19.513 8.199l-3.712-3.712-12.15 12.15a5.25 5.25 0 0 0-1.32 2.214l-.8 2.685a.75.75 0 0 0 .933.933l2.685-.8a5.25 5.25 0 0 0 2.214-1.32L19.513 8.2Z" />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/admin/categories/new"
        aria-label="カテゴリを新規作成"
        title="カテゴリを新規作成"
        className="fixed right-6 bottom-6 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition-colors hover:bg-indigo-700 focus:ring-4 focus:ring-indigo-300 focus:outline-none"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Link>

      <Toast
        toast={toast}
        onClose={() => setToast(null)}
        bottomClassName="bottom-24"
      />
    </main>
  );
}
