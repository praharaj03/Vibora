export type INavLink = { imgURL: string; route: string; label: string };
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
export type IUpdatePost = Omit<INewPost, "userId"> & {
  postId: string;
  imageId: string;
  imageUrl: string;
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
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing: boolean;
  isDemo: boolean;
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
  mediaType: "image" | "video" | "text";
  likeCount: number;
  commentCount: number;
  shareCount: number;
  isLiked: boolean;
  isSaved: boolean;
};
export type CommentDocument = {
  $id: string;
  $createdAt: string;
  body: string;
  author: UserSummary;
  canDelete: boolean;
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
export type MediaDocument = {
  $id: string;
  url: string;
  type: "image" | "video";
  contentType: string;
  size: number;
};
