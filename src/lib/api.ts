import type {
  DocumentList,
  INewPost,
  IUpdatePost,
  IUpdateUser,
  PostDocument,
  SavedDocument,
  UserDocument,
  UserSummary,
} from "@/types";

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(
      body.error || "We couldn't load or save your content. Please try again."
    );
  return body as T;
}

export const getCurrentUser = (signal?: AbortSignal) =>
  api<UserDocument>("/me", { signal });
export const getUsers = (limit = 50) =>
  api<DocumentList<UserSummary>>(`/users?limit=${limit}`);
export const getUserById = (userId: string) =>
  api<UserDocument>(`/users/${encodeURIComponent(userId)}`);
export const getPostById = (postId?: string) =>
  api<PostDocument>(`/posts/${encodeURIComponent(postId || "")}`);
export const getUserPosts = (userId?: string) =>
  api<DocumentList<PostDocument>>(
    `/posts?creator=${encodeURIComponent(userId || "")}&limit=100`
  );
export const getRecentPosts = () =>
  api<DocumentList<PostDocument>>("/posts?limit=20");
export const getInfinitePosts = ({ pageParam }: { pageParam?: string }) =>
  api<DocumentList<PostDocument>>(
    `/posts?limit=9${
      pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""
    }`
  );
export const searchPosts = (term: string) =>
  api<DocumentList<PostDocument>>(
    `/posts?search=${encodeURIComponent(term)}&limit=100`
  );

export async function uploadFile(file: File) {
  const body = new FormData();
  body.set("file", file);
  return api<{ $id: string; imageUrl: string }>("/files", {
    method: "POST",
    body,
  });
}

export const deleteFile = (fileId: string) =>
  api(`/files/${encodeURIComponent(fileId)}`, { method: "DELETE" });
const tags = (value = "") =>
  value
    .split(",")
    .map((tag) => tag.trim().replace(/^#/, ""))
    .filter(Boolean);

export async function createPost(post: INewPost) {
  if (!post.file[0]) throw new Error("Choose a photo for your post.");
  const image = await uploadFile(post.file[0]);
  try {
    return await api<PostDocument>("/posts", {
      method: "POST",
      body: JSON.stringify({
        caption: post.caption,
        location: post.location || "",
        tags: tags(post.tags),
        imageId: image.$id,
      }),
    });
  } catch (error) {
    await deleteFile(image.$id).catch(() => undefined);
    throw error;
  }
}

export async function updatePost(post: IUpdatePost) {
  const image = post.file[0] ? await uploadFile(post.file[0]) : null;
  try {
    return await api<PostDocument>(
      `/posts/${encodeURIComponent(post.postId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          caption: post.caption,
          location: post.location || "",
          tags: tags(post.tags),
          imageId: image?.$id || post.imageId,
        }),
      }
    );
  } catch (error) {
    if (image) await deleteFile(image.$id).catch(() => undefined);
    throw error;
  }
}

export const deletePost = (postId?: string) =>
  api(`/posts/${encodeURIComponent(postId || "")}`, { method: "DELETE" });
export const likePost = (postId: string, liked: boolean) =>
  api<PostDocument>(`/posts/${encodeURIComponent(postId)}/like`, {
    method: "POST",
    body: JSON.stringify({ liked }),
  });
export const savePost = (postId: string) =>
  api<SavedDocument>(`/posts/${encodeURIComponent(postId)}/save`, {
    method: "POST",
  });
export const deleteSavedPost = (savedId: string) =>
  api(`/saves/${encodeURIComponent(savedId)}`, { method: "DELETE" });

export async function updateUser(user: IUpdateUser) {
  const image = user.file[0] ? await uploadFile(user.file[0]) : null;
  try {
    return await api<UserDocument>(
      `/users/${encodeURIComponent(user.userId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          name: user.name,
          bio: user.bio,
          ...(image ? { imageId: image.$id } : {}),
        }),
      }
    );
  } catch (error) {
    if (image) await deleteFile(image.$id).catch(() => undefined);
    throw error;
  }
}
