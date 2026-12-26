"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Post = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  categories: { category: { id: string; name: string } }[];
};

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const response = await fetch("/api/posts", { cache: "no-store" });
        if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
        setPosts((await response.json()) as Post[]);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "記事を取得できませんでした。");
      } finally {
        setLoading(false);
      }
    };
    void loadPosts();
  }, []);

  return (
    <main>
      <h1>記事一覧</h1>
      {loading ? <p>読み込み中...</p> : error ? <p role="alert" className="text-red-700">{error}</p> : posts.length === 0 ? <p>記事はまだありません。</p> : (
        <div className="posts">
          {posts.map((post) => (
            <article className="card" key={post.id}>
              <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })}</time>
              <div className="tags">{post.categories.map(({ category }) => <span key={category.id}>{category.name}</span>)}</div>
              <h2><Link href={`/posts/${encodeURIComponent(post.id)}`}>{post.title}</Link></h2>
              <p>{post.content.replace(/<[^>]*>/g, "").slice(0, 100)}</p>
              <Link href={`/posts/${encodeURIComponent(post.id)}`}>記事を読む →</Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
