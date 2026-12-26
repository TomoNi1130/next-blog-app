"use client";

import { formatDate } from "@/app/_lib/format";
import { sanitizePostHtml } from "@/app/_lib/sanitize";
import {
  CONTENT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  postSchema,
  type PostFormValues,
} from "@/app/_lib/schemas";
import type { CategoryItem } from "@/app/_types/blog";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

type LayoutMode = "split" | "edit" | "preview";

type PostEditorProps = {
  mode: "create" | "edit";
  initialValues: PostFormValues;
  categories: CategoryItem[];
  submitLabel: string;
  submitError: string | null;
  bannerMessage?: string | null;
  sourceNote?: string | null;
  postId?: string;
  postMeta?: {
    createdAt: string;
    updatedAt?: string;
  } | null;
  isDeleting?: boolean;
  onSubmit: (values: PostFormValues) => Promise<void>;
  onDeleteRequest?: () => void;
  onClearError?: () => void;
};

type FormatAction = {
  label: string;
  title: string;
  before: string;
  after: string;
  placeholder: string;
  buttonClass?: string;
};

const FORMAT_ACTIONS: FormatAction[] = [
  {
    label: "B",
    title: "太字 (strong)",
    before: "<strong>",
    after: "</strong>",
    placeholder: "強調テキスト",
    buttonClass: "font-extrabold",
  },
  {
    label: "I",
    title: "斜体 (em)",
    before: "<em>",
    after: "</em>",
    placeholder: "斜体テキスト",
    buttonClass: "italic",
  },
  {
    label: "H2",
    title: "見出し2 (h2)",
    before: "<h2>",
    after: "</h2>",
    placeholder: "見出し",
  },
  {
    label: "H3",
    title: "見出し3 (h3)",
    before: "<h3>",
    after: "</h3>",
    placeholder: "小見出し",
  },
  {
    label: "P",
    title: "段落 (p)",
    before: "<p>",
    after: "</p>",
    placeholder: "段落テキスト",
  },
  {
    label: "List",
    title: "箇条書き (ul/li)",
    before: "<ul>\n  <li>",
    after: "</li>\n</ul>",
    placeholder: "項目",
  },
  {
    label: "Link",
    title: "リンク (a)",
    before: '<a href="https://">',
    after: "</a>",
    placeholder: "リンクテキスト",
  },
  {
    label: "BR",
    title: "改行 (br)",
    before: "<br />",
    after: "",
    placeholder: "",
  },
];

export default function PostEditor({
  mode,
  initialValues,
  categories,
  submitLabel,
  submitError,
  bannerMessage,
  sourceNote,
  postId,
  postMeta,
  isDeleting = false,
  onSubmit,
  onDeleteRequest,
  onClearError,
}: PostEditorProps) {
  const [desktopLayout, setDesktopLayout] = useState<LayoutMode>("split");
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [failedImageURL, setFailedImageURL] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PostFormValues>({
    resolver: zodResolver(postSchema),
    mode: "onTouched",
    defaultValues: initialValues,
  });

  const watchedTitle = useWatch({ control, name: "title" }) ?? "";
  const watchedContent = useWatch({ control, name: "content" }) ?? "";
  const watchedCoverImageURL =
    useWatch({ control, name: "coverImageURL" }) ?? "";
  const rawWatchedCategoryIds = useWatch({ control, name: "categoryIds" });
  const watchedCategoryIds = useMemo(
    () => rawWatchedCategoryIds ?? [],
    [rawWatchedCategoryIds],
  );

  useEffect(() => {
    reset(initialValues);
  }, [initialValues, reset]);

  useEffect(() => {
    if (!isDirty || isSubmitting || isDeleting) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty, isSubmitting, isDeleting]);

  const sanitizedPreviewHtml = useMemo(
    () => sanitizePostHtml(watchedContent),
    [watchedContent],
  );

  const selectedCategories = useMemo(
    () => categories.filter((cat) => watchedCategoryIds.includes(cat.id)),
    [categories, watchedCategoryIds],
  );

  const trimmedImageURL = watchedCoverImageURL.trim();
  const isImageUrlValid = /^https?:\/\/.+/i.test(trimmedImageURL);
  const imageLoadFailed =
    trimmedImageURL !== "" && failedImageURL === trimmedImageURL;

  const toggleCategory = (categoryId: string) => {
    const selectedSet = new Set(watchedCategoryIds);
    if (selectedSet.has(categoryId)) {
      selectedSet.delete(categoryId);
    } else {
      selectedSet.add(categoryId);
    }
    const ordered = categories
      .filter((cat) => selectedSet.has(cat.id))
      .map((cat) => cat.id);
    setValue("categoryIds", ordered, { shouldDirty: true });
  };

  const applyFormat = (action: FormatAction) => {
    const el = textareaRef.current;
    const current = watchedContent;

    if (!el) {
      const inserted = `${action.before}${action.placeholder}${action.after}`;
      setValue("content", `${current}${inserted}`, {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selectedText = current.slice(start, end);
    const inner = selectedText || action.placeholder;
    const inserted = `${action.before}${inner}${action.after}`;
    const nextValue = current.slice(0, start) + inserted + current.slice(end);

    setValue("content", nextValue, {
      shouldDirty: true,
      shouldValidate: true,
    });

    requestAnimationFrame(() => {
      el.focus();
      if (selectedText) {
        const cursorPos = start + inserted.length;
        el.setSelectionRange(cursorPos, cursorPos);
      } else {
        const selectStart = start + action.before.length;
        const selectEnd = selectStart + inner.length;
        el.setSelectionRange(selectStart, selectEnd);
      }
    });
  };

  const contentField = register("content");
  const busy = isSubmitting || isDeleting;
  const submitDisabled = busy || (mode === "edit" && !isDirty);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!submitDisabled) {
          formRef.current?.requestSubmit();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [submitDisabled]);

  const handleInvalidSubmit = () => {
    setMobileTab("edit");
    setDesktopLayout((current) => (current === "preview" ? "split" : current));
  };

  const handlePreviewClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest("a");
    if (!anchor) return;
    event.preventDefault();
    const href = anchor.getAttribute("href");
    if (href && /^https?:\/\//i.test(href)) {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  };

  const editorVisibleDesktop = desktopLayout !== "preview";
  const previewVisibleDesktop = desktopLayout !== "edit";

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)}
      className={`flex min-h-0 flex-1 flex-col bg-white ${
        busy ? "opacity-70" : ""
      }`}
    >
      {busy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35">
          <div className="rounded-lg bg-white px-6 py-4 text-sm font-semibold text-slate-700 shadow-lg">
            処理中...
          </div>
        </div>
      )}

      {/* スマホ用の編集・プレビュー切替バー */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 lg:hidden">
        <div
          role="tablist"
          aria-label="表示切り替え"
          className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "edit"}
            onClick={() => setMobileTab("edit")}
            className={`cursor-pointer rounded px-3 py-1 transition-colors ${
              mobileTab === "edit"
                ? "bg-slate-800 text-white"
                : "text-slate-600"
            }`}
          >
            編集
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "preview"}
            onClick={() => setMobileTab("preview")}
            className={`cursor-pointer rounded px-3 py-1 transition-colors ${
              mobileTab === "preview"
                ? "bg-slate-800 text-white"
                : "text-slate-600"
            }`}
          >
            プレビュー
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {mode === "edit" && isDirty && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
              未保存
            </span>
          )}
          {mode === "edit" && postId && (
            <Link
              href={`/posts/${postId}`}
              className="font-semibold text-indigo-600 hover:underline"
            >
              公開ページ
            </Link>
          )}
        </div>
      </div>

      {(bannerMessage || submitError) && (
        <div className="space-y-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          {bannerMessage && (
            <div
              role="status"
              className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
            >
              {bannerMessage}
            </div>
          )}
          {submitError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {submitError}
            </div>
          )}
        </div>
      )}

      {/* メイン2ペインエリア */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 左ペイン：エディタ */}
        <section
          aria-label="記事編集エリア"
          className={`flex min-h-0 flex-col bg-white lg:border-r lg:border-slate-200 ${
            mobileTab === "edit" ? "flex-1" : "hidden"
          } ${
            editorVisibleDesktop
              ? desktopLayout === "split"
                ? "lg:flex lg:w-1/2"
                : "lg:flex lg:w-full"
              : "lg:hidden"
          }`}
        >
          {/* タイトル入力欄（esa風トップバー） */}
          <div className="border-b border-slate-200 px-4 pt-3 pb-2.5">
            <div className="relative flex items-center">
              <label htmlFor="title" className="sr-only">
                タイトル
              </label>
              <input
                id="title"
                type="text"
                aria-invalid={Boolean(errors.title)}
                placeholder="記事のタイトルを入力"
                {...register("title")}
                className={`w-full rounded-md border px-3 py-2 pr-20 text-base font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:outline-none ${
                  errors.title
                    ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200"
                    : "border-slate-200 bg-slate-100/80 focus:border-indigo-500 focus:ring-indigo-200"
                }`}
              />
              <span
                className={`pointer-events-none absolute right-3 text-xs ${
                  watchedTitle.trim().length > TITLE_MAX_LENGTH
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                }`}
              >
                {watchedTitle.trim().length}/{TITLE_MAX_LENGTH}
              </span>
            </div>

            {sourceNote && (
              <p className="mt-1.5 text-xs text-slate-500">{sourceNote}</p>
            )}
            {errors.title && (
              <p
                role="alert"
                className="mt-1.5 text-xs font-semibold text-red-600"
              >
                {errors.title.message}
              </p>
            )}

            {/* カテゴリ・カバー画像URL */}
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                <label
                  htmlFor="coverImageURL"
                  className="shrink-0 text-xs font-semibold text-slate-600"
                >
                  カバー画像
                </label>
                <input
                  id="coverImageURL"
                  type="url"
                  aria-invalid={Boolean(errors.coverImageURL)}
                  placeholder="https://example.com/image.jpg"
                  {...register("coverImageURL")}
                  className={`w-full rounded-md border px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:outline-none ${
                    errors.coverImageURL
                      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200"
                      : "border-slate-200 bg-slate-50 focus:border-indigo-500 focus:ring-indigo-200"
                  }`}
                />
              </div>
              {errors.coverImageURL && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {errors.coverImageURL.message}
                </p>
              )}

              <fieldset className="flex flex-wrap items-center gap-1.5">
                <legend className="sr-only">カテゴリ</legend>
                <span className="mr-1 text-xs font-semibold text-slate-600">
                  カテゴリ
                </span>
                {categories.length > 0 ? (
                  categories.map((category) => {
                    const checked = watchedCategoryIds.includes(category.id);
                    return (
                      <label
                        key={category.id}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                          checked
                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                            : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(category.id)}
                          className="h-3 w-3 accent-indigo-600"
                        />
                        <span>{category.name}</span>
                      </label>
                    );
                  })
                ) : (
                  <span className="text-xs text-slate-400">
                    カテゴリがありません
                  </span>
                )}
              </fieldset>
            </div>
          </div>

          {/* 書式ツールバー */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-0.5">
              {FORMAT_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  title={action.title}
                  onClick={() => applyFormat(action)}
                  className={`cursor-pointer rounded px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/80 hover:text-slate-900 ${
                    action.buttonClass ?? ""
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs ${
                  watchedContent.trim().length > CONTENT_MAX_LENGTH
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                }`}
              >
                {watchedContent.trim().length} / {CONTENT_MAX_LENGTH}文字
              </span>
              {desktopLayout === "edit" && (
                <button
                  type="button"
                  onClick={() => setDesktopLayout("split")}
                  className="hidden cursor-pointer rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 lg:inline-block"
                >
                  プレビューを表示
                </button>
              )}
            </div>
          </div>

          {/* 本文入力エリア（残り高さを全面使用） */}
          <div className="flex min-h-0 flex-1 flex-col">
            <label htmlFor="content" className="sr-only">
              本文（HTML可）
            </label>
            <textarea
              id="content"
              aria-invalid={Boolean(errors.content)}
              placeholder="本文を入力してください（HTMLタグが使用できます）"
              {...contentField}
              ref={(element) => {
                contentField.ref(element);
                textareaRef.current = element;
              }}
              className={`min-h-[45vh] w-full flex-1 resize-none border-0 p-4 font-mono text-sm leading-7 text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none lg:min-h-0 ${
                errors.content ? "bg-red-50/25" : "bg-white"
              }`}
            />
            {errors.content && (
              <div className="border-t border-red-200 bg-red-50 px-4 py-1.5">
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {errors.content.message}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 右ペイン：リアルタイムプレビュー */}
        <section
          aria-label="記事プレビュー"
          className={`flex min-h-0 flex-col bg-white ${
            mobileTab === "preview" ? "flex-1" : "hidden"
          } ${
            previewVisibleDesktop
              ? desktopLayout === "split"
                ? "lg:flex lg:w-1/2"
                : "lg:flex lg:w-full"
              : "lg:hidden"
          }`}
        >
          {/* 右ペイン上部バー（esa風） */}
          <div className="hidden items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-2 lg:flex">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                プレビュー
              </span>
              {mode === "edit" && isDirty && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  未保存の変更あり
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {mode === "edit" && postId && (
                <Link
                  href={`/posts/${postId}`}
                  className="rounded px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                >
                  公開ページを見る
                </Link>
              )}

              {/* レイアウト切替ボタン（左右分割 / 編集のみ / プレビューのみ） */}
              <div
                role="group"
                aria-label="レイアウト切り替え"
                className="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5"
              >
                <button
                  type="button"
                  title="左右分割表示"
                  aria-pressed={desktopLayout === "split"}
                  onClick={() => setDesktopLayout("split")}
                  className={`cursor-pointer rounded p-1 transition-colors ${
                    desktopLayout === "split"
                      ? "bg-slate-200 text-slate-900"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
                    <path d="M10 3.5v13" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="編集のみ表示"
                  aria-pressed={desktopLayout === "edit"}
                  onClick={() => setDesktopLayout("edit")}
                  className={`cursor-pointer rounded p-1 transition-colors ${
                    desktopLayout === "edit"
                      ? "bg-slate-200 text-slate-900"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
                    <path d="M5.5 7.5h6M5.5 10.5h9M5.5 13.5h5" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="プレビューのみ表示"
                  aria-pressed={desktopLayout === "preview"}
                  onClick={() => setDesktopLayout("preview")}
                  className={`cursor-pointer rounded p-1 transition-colors ${
                    desktopLayout === "preview"
                      ? "bg-slate-200 text-slate-900"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* プレビュー本文（独立スクロール） */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            <article className="mx-auto max-w-3xl">
              {/* カテゴリ（パンくず・タグ風） */}
              {selectedCategories.length > 0 && (
                <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  {selectedCategories.map((category) => (
                    <span
                      key={category.id}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700"
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
              )}

              {/* 記事タイトル */}
              <h1 className="border-b border-slate-200 pb-3 text-2xl font-bold break-words text-slate-900">
                {watchedTitle.trim() || (
                  <span className="font-normal text-slate-400">無題の記事</span>
                )}
              </h1>

              {/* カバー画像プレビュー */}
              {isImageUrlValid && (
                <div className="mt-4">
                  {imageLoadFailed ? (
                    <p
                      role="alert"
                      className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                    >
                      カバー画像を読み込めませんでした。URLが正しいか確認してください。
                    </p>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={trimmedImageURL}
                      alt="カバー画像のプレビュー"
                      onError={() => setFailedImageURL(trimmedImageURL)}
                      className="max-h-72 w-full rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                </div>
              )}

              {/* 本文HTMLプレビュー */}
              {watchedContent.trim() ? (
                <div
                  className="content mt-5 text-slate-800"
                  onClick={handlePreviewClick}
                  dangerouslySetInnerHTML={{ __html: sanitizedPreviewHtml }}
                />
              ) : (
                <p className="mt-6 text-sm text-slate-400">
                  左側のエディタに本文を入力すると、ここにプレビューが表示されます。
                </p>
              )}
            </article>
          </div>
        </section>
      </div>

      {/* 下部固定フッターバー（esa風） */}
      <footer className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <Link
              href="/admin/posts"
              className="font-semibold text-slate-600 hover:text-indigo-600 hover:underline"
            >
              ← 記事管理へ戻る
            </Link>
            {postMeta && (
              <span className="hidden sm:inline">
                作成日: {formatDate(postMeta.createdAt)}
                {postMeta.updatedAt &&
                  postMeta.updatedAt !== postMeta.createdAt &&
                  ` / 最終更新: ${formatDate(postMeta.updatedAt)}`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {mode === "edit" && onDeleteRequest && (
              <button
                type="button"
                disabled={busy}
                onClick={onDeleteRequest}
                className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-3.5 py-1.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                削除
              </button>
            )}

            {mode === "edit" && isDirty && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  reset(initialValues);
                  setFailedImageURL(null);
                  onClearError?.();
                }}
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                元に戻す
              </button>
            )}

            <button
              type="submit"
              disabled={submitDisabled}
              title={`${submitLabel} (Ctrl+S)`}
              className="cursor-pointer rounded-md bg-indigo-600 px-5 py-1.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
            >
              {submitLabel}
            </button>
          </div>
        </div>
      </footer>
    </form>
  );
}
