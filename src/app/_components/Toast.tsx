"use client";

import { useEffect } from "react";

export type ToastMessage = {
  type: "success" | "error";
  text: string;
};

const FLASH_STORAGE_KEY = "next-blog-admin-flash";

export const setFlashToast = (message: ToastMessage): void => {
  try {
    sessionStorage.setItem(FLASH_STORAGE_KEY, JSON.stringify(message));
  } catch {
    // sessionStorage が使えない環境では無視する
  }
};

export const consumeFlashToast = (): ToastMessage | null => {
  try {
    const raw = sessionStorage.getItem(FLASH_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(FLASH_STORAGE_KEY);
    const parsed = JSON.parse(raw) as Partial<ToastMessage>;
    if (
      (parsed.type === "success" || parsed.type === "error") &&
      typeof parsed.text === "string"
    ) {
      return { type: parsed.type, text: parsed.text };
    }
    return null;
  } catch {
    return null;
  }
};

type ToastProps = {
  toast: ToastMessage | null;
  onClose: () => void;
  bottomClassName?: string;
};

export default function Toast({
  toast,
  onClose,
  bottomClassName = "bottom-4",
}: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`fixed right-4 ${bottomClassName} left-4 z-50 sm:left-auto sm:w-auto sm:max-w-sm`}
    >
      <div
        className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-md ${
          isError
            ? "border-red-200 bg-red-50 text-red-800"
            : "border-slate-700 bg-slate-800 text-white"
        }`}
      >
        <span>{toast.text}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="通知を閉じる"
          className={`shrink-0 cursor-pointer rounded px-1.5 text-xs font-bold ${
            isError
              ? "text-red-600 hover:bg-red-100"
              : "text-slate-300 hover:bg-slate-700 hover:text-white"
          }`}
        >
          ×
        </button>
      </div>
    </div>
  );
}
