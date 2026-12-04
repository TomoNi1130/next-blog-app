import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = { title: 'Next Blog', description: 'Next.js と microCMS で作るブログ' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja"><body><header><nav><Link className="brand" href="/">Next Blog</Link><Link href="/about">About</Link></nav></header><div className="container">{children}</div></body></html>;
}
