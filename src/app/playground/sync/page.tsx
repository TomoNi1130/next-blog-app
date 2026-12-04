'use client';
export default function Page() {
  function run() { console.log('同期処理開始'); const start = Date.now(); while (Date.now() - start < 2000) {} console.log('同期処理完了'); }
  return <main><h1>同期処理の実験</h1><p>ボタンを押すと約2秒間画面操作が止まります。コンソールも確認してください。</p><button onClick={run}>同期処理を実行</button><p><input type="checkbox" /> 操作の確認</p></main>;
}
