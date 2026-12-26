import { z } from "zod";

export const TITLE_MAX_LENGTH = 100;
export const CONTENT_MAX_LENGTH = 10000;
export const CATEGORY_NAME_MIN_LENGTH = 2;
export const CATEGORY_NAME_MAX_LENGTH = 16;

export const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "タイトルを入力してください。")
    .max(
      TITLE_MAX_LENGTH,
      `タイトルは${TITLE_MAX_LENGTH}文字以内で入力してください。`,
    ),
  content: z
    .string()
    .trim()
    .min(1, "本文を入力してください。")
    .max(
      CONTENT_MAX_LENGTH,
      `本文は${CONTENT_MAX_LENGTH}文字以内で入力してください。`,
    ),
  coverImageURL: z
    .string()
    .trim()
    .min(1, "カバー画像URLを入力してください。")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    }, "http:// または https:// で始まる有効なURLを入力してください。"),
  categoryIds: z.array(z.string()),
});

export type PostFormValues = z.infer<typeof postSchema>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      CATEGORY_NAME_MIN_LENGTH,
      `カテゴリ名は${CATEGORY_NAME_MIN_LENGTH}文字以上で入力してください。`,
    )
    .max(
      CATEGORY_NAME_MAX_LENGTH,
      `カテゴリ名は${CATEGORY_NAME_MAX_LENGTH}文字以内で入力してください。`,
    ),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
