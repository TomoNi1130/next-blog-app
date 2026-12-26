"use client";

import ConfirmDialog from "@/app/_components/ConfirmDialog";
import Toast, {
  setFlashToast,
  type ToastMessage,
} from "@/app/_components/Toast";
import {
  CATEGORY_NAME_MAX_LENGTH,
  categorySchema,
  type CategoryFormValues,
} from "@/app/_lib/schemas";
import type { CategoryItem } from "@/app/_types/blog";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    mode: "onChange",
    defaultValues: { name: "" },
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        const data = (await res.json()) as CategoryItem[];
        if (!cancelled) {
          setCategories(data);
          setFetchError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setCategories(null);
          setFetchError(
            cause instanceof Error
              ? `カテゴリの取得に失敗しました: ${cause.message}`
              : "カテゴリの取得に失敗しました。",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const currentCategory = categories?.find((c) => c.id === id) ?? null;

  const onSubmit = async (values: CategoryFormValues) => {
    if (currentCategory && values.name === currentCategory.name) {
      setError("name", { message: "現在のカテゴリ名と同じです。" });
      return;
    }
    if (categories?.some((c) => c.name === values.name && c.id !== id)) {
      setError("name", { message: "同じ名前のカテゴリが既に存在します。" });
      return;
    }

    setSubmitError(null);
    try {
      const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: "PUT",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `${res.status}: ${res.statusText}`);
      }

      reset({ name: "" });
      setReloadKey((k) => k + 1);
      setToast({
        type: "success",
        text: `カテゴリ名を「${values.name}」に変更しました。`,
      });
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "カテゴリの名前変更に失敗しました。",
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!currentCategory) return;

    setIsDeleting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `${res.status}: ${res.statusText}`);
      }
      setFlashToast({
        type: "success",
        text: `カテゴリ「${currentCategory.name}」を削除しました。`,
      });
      router.replace("/admin/categories");
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "カテゴリの削除に失敗しました。",
      );
      setConfirmDeleteOpen(false);
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <main>
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
          読み込み中...
        </div>
      </main>
    );
  }

  if (!categories) {
    return (
      <main className="space-y-4">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {fetchError}
        </div>
        <Link
          href="/admin/categories"
          className="inline-block text-sm font-semibold text-indigo-600 hover:underline"
        >
          ← カテゴリ管理へ戻る
        </Link>
      </main>
    );
  }

  if (!currentCategory) {
    return (
      <main className="space-y-4">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          指定されたカテゴリは見つかりませんでした。
        </div>
        <Link
          href="/admin/categories"
          className="inline-block text-sm font-semibold text-indigo-600 hover:underline"
        >
          ← カテゴリ管理へ戻る
        </Link>
      </main>
    );
  }

  const busy = isSubmitting || isDeleting;
  const postCount = currentCategory._count?.posts ?? 0;

  return (
    <main className="space-y-5">
      <div className="space-y-1">
        <Link
          href="/admin/categories"
          className="text-sm font-medium text-slate-500 hover:text-indigo-600 hover:underline"
        >
          ← カテゴリ管理へ戻る
        </Link>
        <h1 className="text-slate-900">カテゴリの編集・削除</h1>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className={`space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-xs ${
          busy ? "opacity-60" : ""
        }`}
      >
        <div className="space-y-1">
          <div className="text-sm font-bold text-slate-800">現在のカテゴリ名</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-slate-900">
              {currentCategory.name}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              記事 {postCount}件
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="name" className="text-sm font-bold text-slate-800">
              新しいカテゴリ名
            </label>
            <span
              className={`text-xs ${
                watchedName.trim().length > CATEGORY_NAME_MAX_LENGTH
                  ? "font-semibold text-red-600"
                  : "text-slate-400"
              }`}
            >
              {watchedName.trim().length} / {CATEGORY_NAME_MAX_LENGTH}文字
            </span>
          </div>
          <input
            id="name"
            type="text"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            placeholder="新しいカテゴリ名を入力してください"
            {...register("name")}
            className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:outline-none ${
              errors.name
                ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
            }`}
          />
          {errors.name && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmDeleteOpen(true)}
            className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            このカテゴリを削除
          </button>
          <button
            type="submit"
            disabled={busy || watchedName.trim() === ""}
            className="cursor-pointer rounded-md bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            カテゴリ名を変更
          </button>
        </div>
      </form>

      <section className="space-y-2.5">
        <h2 className="text-slate-800">既存のカテゴリ一覧</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/admin/categories/${category.id}`}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${
                category.id === id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="カテゴリを削除しますか？"
        description={`カテゴリ「${currentCategory.name}」を削除します。この操作は取り消せません。`}
        note={
          postCount > 0
            ? `現在 ${postCount}件の記事に設定されています。削除すると対象記事からこのカテゴリが外れます。`
            : undefined
        }
        confirmLabel="削除する"
        busy={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
