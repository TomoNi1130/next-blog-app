import Link from 'next/link';
import { getPosts, isDemo, type Post } from './_lib/posts';

export const dynamic = 'force-dynamic';
export default async function Home() {
  let posts: Post[];
  try { posts = await getPosts(); } catch (error) { return <main><h1>記事一覧</h1><p role="alert">{error instanceof Error ? error.message : '記事を取得できませんでした。'}</p></main>; }
  return <main><h1>記事一覧</h1>{isDemo && <p className="notice">サンプル表示中です。microCMS の設定方法は README を確認してください。</p>}<div className="posts">{posts.length === 0 && <p>記事はまだありません。</p>}{posts.map(post => <article className="card" key={post.id}><time>{new Date(post.createdAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}</time><div className="tags">{post.categories?.map(category => <span key={category.id}>{category.name}</span>)}</div><h2><Link href={`/posts/${encodeURIComponent(post.id)}`}>{post.title}</Link></h2><p>{post.content.replace(/<[^>]*>/g, '').slice(0, 100)}</p><Link href={`/posts/${encodeURIComponent(post.id)}`}>記事を読む →</Link></article>)}</div></main>;
}
