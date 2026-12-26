"use client";

import Toast, { type ToastMessage } from "@/app/_components/Toast";
import {
  CATEGORY_NAME_MAX_LENGTH,
  categorySchema,
  type CategoryFormValues,
} from "@/app/_lib/schemas";
import type { CategoryItem } from "@/app/_types/blog";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

export default function NewCategoryPage() {
  const [categories, setCategories] = useState<CategoryItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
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

  const onSubmit = async (values: CategoryFormValues) => {
    if (categories?.some((c) => c.name === values.name)) {
      setError("name", { message: "同じ名前のカテゴリが既に存在します。" });
      return;
    }

    setSubmitError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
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
        text: `カテゴリ「${values.name}」を作成しました。`,
      });
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "カテゴリの作成に失敗しました。",
      );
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

  return (
    <main className="space-y-5">
      <div className="space-y-1">
        <Link
          href="/admin/categories"
          className="text-sm font-medium text-slate-500 hover:text-indigo-600 hover:underline"
        >
          ← カテゴリ管理へ戻る
        </Link>
        <h1 className="text-slate-900">カテゴリの新規作成</h1>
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
          isSubmitting ? "opacity-60" : ""
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="name" className="text-sm font-bold text-slate-800">
              カテゴリ名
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

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
          <Link
            href="/admin/categories"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || watchedName.trim() === ""}
            className="cursor-pointer rounded-md bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            カテゴリを作成
          </button>
        </div>
      </form>

      <section className="space-y-2.5">
        <h2 className="text-slate-800">作成済みのカテゴリ一覧</h2>
        {categories.length === 0 ? (
          <p className="text-sm text-slate-500">
            カテゴリはまだ作成されていません。
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/admin/categories/${category.id}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                {category.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
