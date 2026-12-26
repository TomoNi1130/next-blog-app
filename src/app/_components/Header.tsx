"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/admin/posts", label: "記事管理" },
  { href: "/admin/categories", label: "カテゴリ管理" },
  { href: "/about", label: "About" },
];

type HeaderProps = {
  fullWidth?: boolean;
};

export default function Header({ fullWidth = false }: HeaderProps) {
  const pathname = usePathname();

  return (
    <header className="shrink-0 bg-slate-800 text-white shadow-sm">
      <div
        className={`mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
          fullWidth ? "max-w-none lg:px-5" : "max-w-4xl"
        }`}
      >
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-white hover:text-slate-200"
        >
          Next Blog
        </Link>
        <nav
          aria-label="メインメニュー"
          className="flex flex-wrap items-center gap-4 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  isActive
                    ? "text-white underline decoration-indigo-400 decoration-2 underline-offset-4"
                    : "text-slate-300 transition-colors hover:text-white"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
