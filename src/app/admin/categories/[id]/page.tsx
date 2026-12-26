"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type CategoryApiResponse = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

const Page: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchErrorMsg, setFetchErrorMsg] = useState<string | null>(null);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryNameError, setNewCategoryNameError] = useState("");
  const [categories, setCategories] = useState<CategoryApiResponse[] | null>(
    null,
  );

  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const currentCategoryName = categories?.find((c) => c.id === id)?.name ?? null;

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const res = await fetch("/api/categories", {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) {
          if (!cancelled) setCategories(null);
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        const data = (await res.json()) as CategoryApiResponse[];
        if (!cancelled) {
          setCategories(data);
          setFetchErrorMsg(null);
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error
            ? `カテゴリの一覧のフェッチ処理でエラーが発生しました: ${error.message}`
            : `予期せぬエラーが発生しました: ${error}`;
        console.error(errorMsg);
        if (!cancelled) setFetchErrorMsg(errorMsg);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const isValidCategoryName = (name: string): string => {
    if (name.length < 2 || name.length > 16) {
      return "2文字以上16文字以内で入力してください。";
    }
    if (categories && categories.some((c) => c.name === name)) {
      return "同じ名前のカテゴリが既に存在します。";
    }
    return "";
  };

  const updateNewCategoryName = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewCategoryNameError(isValidCategoryName(value));
    setNewCategoryName(value);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PUT",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newCategoryName }),
      });

      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }

      setNewCategoryName("");
      setNewCategoryNameError("");
      setReloadKey((k) => k + 1);
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? `カテゴリのPUTリクエストに失敗しました\n${error.message}`
          : `予期せぬエラーが発生しました\n${error}`;
      console.error(errorMsg);
      window.alert(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `カテゴリ「${currentCategoryName}」を本当に削除しますか？`,
      )
    ) {
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "DELETE",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`);
      }

      router.replace("/admin/categories");
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? `カテゴリのDELETEリクエストに失敗しました\n${error.message}`
          : `予期せぬエラーが発生しました\n${error}`;
      console.error(errorMsg);
      window.alert(errorMsg);
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <main>
        <p className="text-slate-500">Loading...</p>
      </main>
    );
  }

  if (!categories) {
    return (
      <main>
        <p className="text-red-500">{fetchErrorMsg}</p>
      </main>
    );
  }

  if (currentCategoryName === null) {
    return (
      <main className="space-y-4">
        <p className="text-red-500">
          指定された id={id} のカテゴリは存在しません。
        </p>
        <Link href="/admin/categories/new">← カテゴリの新規作成へ</Link>
      </main>
    );
  }

  const isSubmitDisabled =
    isSubmitting || newCategoryNameError !== "" || newCategoryName === "";

  return (
    <main>
      <h1 className="mb-4 text-2xl font-bold">カテゴリの編集・削除</h1>

      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white px-8 py-4 shadow-lg">
            <p className="text-slate-600">処理中...</p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`mb-8 space-y-4 ${isSubmitting ? "opacity-50" : ""}`}
      >
        <div className="space-y-1">
          <div className="font-bold">現在のカテゴリの名前</div>
          <p className="text-slate-600">{currentCategoryName}</p>
        </div>

        <div className="space-y-1">
          <label htmlFor="name" className="block font-bold">
            新しいカテゴリの名前
          </label>
          <input
            type="text"
            id="name"
            name="name"
            className="w-full rounded-md border-2 border-slate-300 bg-white px-3 py-2"
            placeholder="新しいカテゴリの名前を記入してください"
            value={newCategoryName}
            onChange={updateNewCategoryName}
            autoComplete="off"
            required
          />
          {newCategoryNameError && (
            <p className="text-sm font-bold text-red-500">
              {newCategoryNameError}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className={`rounded-md px-5 py-2 font-bold text-white ${
              isSubmitDisabled
                ? "cursor-not-allowed bg-indigo-300"
                : "cursor-pointer bg-indigo-500 hover:bg-indigo-600"
            }`}
          >
            カテゴリの名前を変更
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleDelete}
            className="cursor-pointer rounded-md bg-red-500 px-5 py-2 font-bold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            削除
          </button>
        </div>
      </form>

      <section>
        <h2 className="mb-2 text-xl font-bold">既存のカテゴリの一覧</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/admin/categories/${category.id}`}
              className="rounded-md border border-slate-400 bg-white px-3 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
};

export default Page;
