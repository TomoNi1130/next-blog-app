"use client";

import Toast, {
  consumeFlashToast,
  type ToastMessage,
} from "@/app/_components/Toast";
import { formatDate, stripHtml } from "@/app/_lib/format";
import type { CategoryItem, PostSummary } from "@/app/_types/blog";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

type SortKey = "newest" | "oldest" | "title_asc";
const UNCATEGORIZED_VALUE = "__uncategorized__";

function AdminPostsContent() {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get("category") ?? "";

  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] =
    useState(initialCategoryParam);
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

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

    const loadData = async () => {
      try {
        const [postsRes, categoriesRes] = await Promise.all([
          fetch("/api/posts", { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);

        if (!postsRes.ok) {
          throw new Error(`${postsRes.status}: ${postsRes.statusText}`);
        }
        const postsData = (await postsRes.json()) as PostSummary[];
        const categoriesData = categoriesRes.ok
          ? ((await categoriesRes.json()) as CategoryItem[])
          : [];

        if (!cancelled) {
          setPosts(postsData);
          setCategories(categoriesData);
          setSelectedCategoryId((current) => {
            if (current === "" || current === UNCATEGORIZED_VALUE) {
              return current;
            }
            return categoriesData.some((cat) => cat.id === current)
              ? current
              : "";
          });
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? `投稿記事の取得に失敗しました: ${cause.message}`
              : "投稿記事の取得に失敗しました。",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const filteredPosts = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    const list = posts.filter((post) => {
      if (selectedCategoryId === UNCATEGORIZED_VALUE) {
        if (post.categories.length > 0) return false;
      } else if (selectedCategoryId !== "") {
        const hasCategory = post.categories.some(
          ({ category }) => category.id === selectedCategoryId,
        );
        if (!hasCategory) return false;
      }

      if (keyword !== "") {
        const inTitle = post.title.toLowerCase().includes(keyword);
        const inContent = stripHtml(post.content)
          .toLowerCase()
          .includes(keyword);
        if (!inTitle && !inContent) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "title_asc":
          return a.title.localeCompare(b.title, "ja");
        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

    return list;
  }, [posts, query, selectedCategoryId, sortBy]);

  const isFiltered = query.trim() !== "" || selectedCategoryId !== "";

  const resetFilters = () => {
    setQuery("");
    setSelectedCategoryId("");
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <main className="space-y-5 pb-20">
      <div>
        <h1 className="text-slate-900">投稿記事管理</h1>
        <p className="mt-1 text-sm text-slate-500">
          公開中の記事: {loading ? "-" : `${posts.length}件`}
        </p>
      </div>

      {!loading && !error && posts.length > 0 && (
        <section
          aria-label="記事の検索と絞り込み"
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label htmlFor="post-search" className="sr-only">
                タイトル・本文で検索
              </label>
              <input
                id="post-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="タイトル・本文で検索"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="post-category-filter" className="sr-only">
                カテゴリで絞り込み
              </label>
              <select
                id="post-category-filter"
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              >
                <option value="">すべてのカテゴリ</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
                <option value={UNCATEGORIZED_VALUE}>カテゴリ未設定</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="post-sort" className="sr-only">
                並び順
              </label>
              <select
                id="post-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              >
                <option value="newest">新しい順</option>
                <option value="oldest">古い順</option>
                <option value="title_asc">タイトル順</option>
              </select>
            </div>
          </div>

          {isFiltered && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <span>
                全{posts.length}件中 {filteredPosts.length}件を表示
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-semibold text-indigo-600 hover:underline"
              >
                条件をリセット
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
      ) : posts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">投稿記事はまだありません。</p>
          <Link
            href="/admin/posts/new"
            className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            最初の記事を作成する →
          </Link>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            条件に一致する記事は見つかりませんでした。
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            検索・絞り込みをリセット
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredPosts.map((post) => {
            const excerpt = stripHtml(post.content);
            const imageFailed = brokenImages[post.id] === true;

            return (
              <li
                key={post.id}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Link
                    href={`/posts/${post.id}`}
                    className="block shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 sm:h-24 sm:w-36"
                  >
                    {post.coverImageURL && !imageFailed ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={post.coverImageURL}
                        alt={`${post.title}のカバー画像`}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [post.id]: true,
                          }))
                        }
                        className="h-40 w-full object-cover sm:h-full"
                      />
                    ) : (
                      <div className="flex h-36 w-full items-center justify-center text-xs text-slate-400 sm:h-full">
                        画像なし
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <time dateTime={post.createdAt}>
                        {formatDate(post.createdAt)}
                      </time>
                      {post.categories.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {post.categories.map(({ category }) => (
                            <button
                              key={category.id}
                              type="button"
                              onClick={() =>
                                setSelectedCategoryId(
                                  selectedCategoryId === category.id
                                    ? ""
                                    : category.id,
                                )
                              }
                              title={`「${category.name}」で絞り込む`}
                              className={`cursor-pointer rounded-full px-2 py-0.5 font-semibold transition-colors ${
                                selectedCategoryId === category.id
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              {category.name}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCategoryId(
                              selectedCategoryId === UNCATEGORIZED_VALUE
                                ? ""
                                : UNCATEGORIZED_VALUE,
                            )
                          }
                          title="カテゴリ未設定の記事で絞り込む"
                          className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
                            selectedCategoryId === UNCATEGORIZED_VALUE
                              ? "bg-indigo-600 font-semibold text-white"
                              : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                          }`}
                        >
                          カテゴリ未設定
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <h2 className="min-w-0 flex-1 break-words">
                        <Link
                          href={`/posts/${post.id}`}
                          className="text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {post.title}
                        </Link>
                      </h2>

                      <div className="flex shrink-0 items-center gap-1">
                        <Link
                          href={`/admin/posts/${post.id}`}
                          aria-label={`「${post.title}」を編集`}
                          title="編集"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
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

                        <Link
                          href={`/admin/posts/new?from=${encodeURIComponent(post.id)}`}
                          aria-label={`「${post.title}」を複製して新規作成`}
                          title="記事を複製"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5"
                            aria-hidden="true"
                          >
                            <rect x="9" y="9" width="11" height="12" rx="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                        </Link>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-sm text-slate-600">
                      {excerpt}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/admin/posts/new"
        aria-label="記事を新規作成"
        title="記事を新規作成"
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

export default function AdminPostsPage() {
  return (
    <Suspense
      fallback={
        <main>
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
            読み込み中...
          </div>
        </main>
      }
    >
      <AdminPostsContent />
    </Suspense>
  );
}
