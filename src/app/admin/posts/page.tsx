"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PostSummary } from "@/app/_types/blog";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

const stripHtml = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadPosts = async () => {
      try {
        const res = await fetch("/api/posts", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        const data = (await res.json()) as PostSummary[];
        if (!cancelled) {
          setPosts(data);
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

    void loadPosts();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (post: PostSummary) => {
    if (!window.confirm(`投稿記事「${post.title}」を削除しますか？`)) return;

    setDeletingId(post.id);
    try {
      const res = await fetch(`/api/admin/posts/${post.id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
    } catch (cause) {
      window.alert(
        cause instanceof Error
          ? `投稿記事の削除に失敗しました。\n${cause.message}`
          : "投稿記事の削除に失敗しました。",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-slate-900">投稿記事管理</h1>
          <p className="mt-1 text-sm text-slate-500">
            公開中の記事: {loading ? "-" : `${posts.length}件`}
          </p>
        </div>
        <Link
          href="/admin/posts/new"
          className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          ＋ 記事を新規作成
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
      ) : (
        <ul className="space-y-4">
          {posts.map((post) => {
            const excerpt = stripHtml(post.content);
            const isDeleting = deletingId === post.id;

            return (
              <li
                key={post.id}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  {post.coverImageURL && (
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className="block shrink-0 overflow-hidden rounded-md border border-slate-100 bg-slate-100 sm:h-24 sm:w-36"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.coverImageURL}
                        alt={`${post.title}のカバー画像`}
                        className="h-40 w-full object-cover sm:h-full"
                      />
                    </Link>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <time dateTime={post.createdAt}>
                          {formatDate(post.createdAt)}
                        </time>
                        {post.categories.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {post.categories.map(({ category }) => (
                              <span
                                key={category.id}
                                className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700"
                              >
                                {category.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">カテゴリ未設定</span>
                        )}
                      </div>

                      <h2>
                        <Link
                          href={`/admin/posts/${post.id}`}
                          className="text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {post.title}
                        </Link>
                      </h2>

                      <p className="line-clamp-2 text-sm text-slate-600">
                        {excerpt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                      <Link
                        href={`/posts/${post.id}`}
                        className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      >
                        公開ページ
                      </Link>
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        編集
                      </Link>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDelete(post)}
                        className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDeleting ? "削除中..." : "削除"}
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
