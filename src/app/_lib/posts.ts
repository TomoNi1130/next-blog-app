export type Post = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  categories?: { id: string; name: string }[];
  coverImage?: { url: string; width: number; height: number };
};

const sample: Post[] = [
  { id: 'welcome', title: 'ブログへようこそ', content: '<p>Next.js と microCMS を使ったブログのサンプル記事です。</p>', createdAt: '2026-11-01T00:00:00Z', categories: [{ id: 'sample', name: 'お知らせ' }] },
  { id: 'learning', title: 'Web アプリ開発を学ぶ', content: '<p>記事一覧と詳細ページを作成しました。</p>', createdAt: '2026-11-02T00:00:00Z', categories: [{ id: 'study', name: '学習' }] },
];

export const isDemo = !process.env.MICROCMS_BASE_EP || !process.env.MICROCMS_API_KEY;

async function request(path: string) {
  const base = process.env.MICROCMS_BASE_EP;
  const key = process.env.MICROCMS_API_KEY;
  if (!base || !key) throw new Error('microCMS の環境変数が設定されていません。');
  const response = await fetch(`${base.replace(/\/$/, '')}/${path}`, {
    headers: { 'X-MICROCMS-API-KEY': key }, cache: 'no-store',
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`記事の取得に失敗しました (${response.status})`);
  return response.json();
}

export async function getPosts(): Promise<Post[]> {
  if (isDemo) return sample;
  const data = await request('posts');
  if (!data || !Array.isArray(data.contents)) throw new Error('記事一覧の形式が正しくありません。');
  return data.contents as Post[];
}

export async function getPost(id: string): Promise<Post | null> {
  if (isDemo) return sample.find(post => post.id === id) ?? null;
  return await request(`posts/${encodeURIComponent(id)}`) as Post | null;
}
