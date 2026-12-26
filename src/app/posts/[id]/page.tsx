"use client";

import DOMPurify from "isomorphic-dompurify";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

type Post = {
  id: string;
  title: string;
  content: string;
  coverImageURL: string;
  createdAt: string;
  categories: { category: { id: string; name: string } }[];
};

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPost = async () => {
      try {
        const response = await fetch(`/api/posts/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (response.status === 404) {
          setError("指定された投稿記事はありません。");
          return;
        }
        if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
        setPost((await response.json()) as Post);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "記事を取得できませんでした。");
      } finally {
        setLoading(false);
      }
    };
    void loadPost();
  }, [id]);

  if (loading) return <main><p>読み込み中...</p></main>;
  if (!post) return <main className="space-y-4"><h1>記事を表示できません</h1><p role="alert" className="text-red-700">{error ?? "投稿記事が見つかりません。"}</p><Link href="/">← 記事一覧へ</Link></main>;

  const html = DOMPurify.sanitize(post.content, {
    ALLOWED_TAGS: ["p", "b", "strong", "i", "em", "u", "br", "ul", "ol", "li", "h2", "h3", "a"],
    ALLOWED_ATTR: ["href"],
  });

  return (
    <main>
      <article>
        <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })}</time>
        <h1>{post.title}</h1>
        <div className="tags">{post.categories.map(({ category }) => <span key={category.id}>{category.name}</span>)}</div>
        {post.coverImageURL && <img className="cover" src={post.coverImageURL} alt={`${post.title}のカバー画像`} />}
        <div className="content" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
      <Link href="/">← 記事一覧へ</Link>
    </main>
  );
}
