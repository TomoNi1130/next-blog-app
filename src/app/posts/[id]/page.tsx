import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import { getPost } from '../../_lib/posts';
import type { Category } from "@/generated/prisma/client";

export const dynamic = 'force-dynamic';
export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let post;
  try { post = await getPost(id); } catch (error) { return <main><p role="alert">{error instanceof Error ? error.message : '記事を取得できませんでした。'}</p><Link href="/">一覧に戻る</Link></main>; }
  if (!post) notFound();
  const html = DOMPurify.sanitize(post.content, { ALLOWED_TAGS: ['p', 'b', 'strong', 'i', 'em', 'u', 'br', 'ul', 'ol', 'li', 'h2', 'h3', 'a'], ALLOWED_ATTR: ['href'] });
  return <main><article><time>{new Date(post.createdAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}</time><h1>{post.title}</h1><div className="tags">{post.categories?.map(category => <span key={category.id}>{category.name}</span>)}</div>{post.coverImage && <Image className="cover" src={post.coverImage.url} width={post.coverImage.width} height={post.coverImage.height} alt="記事のカバー画像" />}<div className="content" dangerouslySetInnerHTML={{ __html: html }} /></article><Link href="/">← 記事一覧へ</Link></main>;
}
