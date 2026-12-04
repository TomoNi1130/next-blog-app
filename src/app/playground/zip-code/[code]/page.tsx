export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let result: string;
  try {
    const response = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${encodeURIComponent(code)}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    result = JSON.stringify(await response.json(), null, 2);
  } catch (error) { result = `取得に失敗しました: ${error instanceof Error ? error.message : '不明なエラー'}`; }
  return <main><h1>郵便番号 {code} の検索</h1><pre>{result}</pre></main>;
}
