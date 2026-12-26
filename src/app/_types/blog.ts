export type CategorySummary = {
  id: string;
  name: string;
};

export type CategoryItem = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    posts: number;
  };
};

export type PostSummary = {
  id: string;
  title: string;
  content: string;
  coverImageURL: string;
  createdAt: string;
  updatedAt?: string;
  categories: {
    category: CategorySummary;
  }[];
};

export type PostDetail = PostSummary;
