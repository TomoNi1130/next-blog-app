import type { Metadata } from "next";
import Header from "@/app/_components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next Blog",
  description: "Next.js と Prisma で作るブログアプリ",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <Header />
        <div className="container">{children}</div>
      </body>
    </html>
  );
}
