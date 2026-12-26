"use client";

import Header from "@/app/_components/Header";
import { usePathname } from "next/navigation";

type LayoutShellProps = {
  children: React.ReactNode;
};

export default function LayoutShell({ children }: LayoutShellProps) {
  const pathname = usePathname();
  const isPostEditor = /^\/admin\/posts\/[^/]+$/.test(pathname);

  if (isPostEditor) {
    return (
      <div className="flex min-h-dvh flex-col bg-white lg:h-dvh lg:overflow-hidden">
        <Header fullWidth />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <div className="container">{children}</div>
    </>
  );
}
