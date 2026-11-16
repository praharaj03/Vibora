import type {
  DocumentList,
  CommentDocument,
  MediaDocument,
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
export const searchUsers = (search: string) =>
  api<DocumentList<UserSummary>>(
    `/users?limit=100&search=${encodeURIComponent(search)}`
  );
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

export async function uploadFile(
  file: File,
  purpose: "post" | "avatar" = "post"
) {
  const { optimizePhoto } = await import("./optimize-photo");
  const ready = await optimizePhoto(file);
  const reservation = await api<{ $id: string; pathname: string }>("/media", {
    method: "POST",
    body: JSON.stringify({
      contentType: ready.type,
      size: ready.size,
      purpose,
    }),
  });
  try {
    const { uploadPresigned } = await import("@vercel/blob/client");
    await uploadPresigned(reservation.pathname, ready, {
      access: "public",
      handleUploadUrl: "/api/uploads",
      clientPayload: reservation.$id,
      contentType: ready.type,
      multipart: ready.size > 5 * 1024 * 1024,
    });
    const result = await api<MediaDocument>(
      `/media/${reservation.$id}/complete`,
      { method: "POST" }
    );
    return { $id: result.$id, imageUrl: result.url };
  } catch (error) {
    await deleteFile(reservation.$id).catch(() => undefined);
    throw error;
  }
}
export const deleteFile = (mediaId: string) =>
  api(`/media/${encodeURIComponent(mediaId)}`, { method: "DELETE" });
const tags = (value = "") =>
  value
    .split(",")
    .map((tag) => tag.trim().replace(/^#/, ""))
    .filter(Boolean);

export async function createPost(post: INewPost) {
  const image = post.file[0] ? await uploadFile(post.file[0]) : null;
  try {
    return await api<PostDocument>("/posts", {
      method: "POST",
      body: JSON.stringify({
        caption: post.caption,
        location: post.location || "",
        tags: tags(post.tags),
        imageId: image?.$id || "",
      }),
    });
  } catch (error) {
    if (image) await deleteFile(image.$id).catch(() => undefined);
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
  const image = user.file[0] ? await uploadFile(user.file[0], "avatar") : null;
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

export const getFeed = ({
  pageParam,
  feed = "discover",
}: {
  pageParam?: string;
  feed?: "discover" | "following";
}) =>
  api<DocumentList<PostDocument>>(
    `/posts?limit=12&feed=${feed}${
      pageParam ? "&cursor=" + encodeURIComponent(pageParam) : ""
    }`
  );
export const followUser = (userId: string, following: boolean) =>
  api<UserDocument>(`/users/${encodeURIComponent(userId)}/follow`, {
    method: "POST",
    body: JSON.stringify({ following }),
  });
export const getConnections = (
  userId: string,
  kind: "followers" | "following",
  cursor?: string
) =>
  api<DocumentList<UserSummary>>(
    `/users/${encodeURIComponent(userId)}/${kind}${
      cursor ? "?cursor=" + encodeURIComponent(cursor) : ""
    }`
  );
export const getComments = (postId: string, cursor?: string) =>
  api<DocumentList<CommentDocument>>(
    `/posts/${encodeURIComponent(postId)}/comments${
      cursor ? "?cursor=" + encodeURIComponent(cursor) : ""
    }`
  );
export const addComment = (postId: string, body: string) =>
  api<CommentDocument>(`/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
export const deleteComment = (commentId: string) =>
  api(`/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
export const sharePost = (postId: string) =>
  api<PostDocument>(`/posts/${encodeURIComponent(postId)}/share`, {
    method: "POST",
  });
export const unsavePost = (postId: string) =>
  api(`/posts/${encodeURIComponent(postId)}/save`, { method: "DELETE" });
export const getTrending = () =>
  api<{ tag: string; count: number }[]>("/trending");
