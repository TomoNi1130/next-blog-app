'use client';
export default function Page() {
  async function run() { console.log('非同期処理開始'); await new Promise(resolve => setTimeout(resolve, 2000)); console.log('非同期処理完了'); }
  return <main><h1>非同期処理の実験</h1><p>ボタンを押して待っている間も画面を操作できます。コンソールも確認してください。</p><button onClick={run}>非同期処理を実行</button><p><input type="checkbox" /> 操作の確認</p></main>;
}
