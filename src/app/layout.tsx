import LayoutShell from "@/app/_components/LayoutShell";
import type { Metadata } from "next";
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
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
