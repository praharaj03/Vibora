export type INavLink = {
  imgURL: string;
  route: string;
  label: string;
};

export type IUpdateUser = {
  userId: string;
  name: string;
  bio: string;
  imageId: string;
  imageUrl: string;
  file: File[];
};

export type INewPost = {
  userId: string;
  caption: string;
  file: File[];
  location?: string;
  tags?: string;
};

export type IUpdatePost = {
  postId: string;
  caption: string;
  imageId: string;
  imageUrl: string;
  file: File[];
  location?: string;
  tags?: string;
};

export type IUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  imageUrl: string;
  bio: string;
};

export type UserSummary = {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  name: string;
  username: string;
  imageUrl: string;
  bio: string;
};

export type PostDocument = {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  creator: UserSummary;
  caption: string;
  location: string;
  tags: string[];
  imageId: string;
  imageUrl: string;
  likes: { $id: string }[];
};

export type SavedDocument = { $id: string; post: PostDocument };

export type UserDocument = UserSummary & {
  email: string;
  imageId: string;
  posts: PostDocument[];
  liked: PostDocument[];
  save: SavedDocument[];
};

export type DocumentList<T> = { documents: T[]; nextCursor?: string };
