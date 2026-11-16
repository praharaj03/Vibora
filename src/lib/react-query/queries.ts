import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { QUERY_KEYS } from "./queryKeys";
import {
  createPost,
  updatePost,
  deletePost,
  getCurrentUser,
  getUsers,
  getUserById,
  getRecentPosts,
  getInfinitePosts,
  getUserPosts,
  getPostById,
  searchPosts,
  likePost,
  savePost,
  deleteSavedPost,
  updateUser,
  getFeed,
  followUser,
  unsavePost,
  sharePost,
} from "@/lib/api";

export function useRefreshSocial() {
  const client = useQueryClient();
  return () =>
    client.invalidateQueries({
      predicate: (query) => query.queryKey[0] !== "clerk-profile",
    });
}

export const useFeed = (feed: "discover" | "following") =>
  useInfiniteQuery({
    queryKey: ["feed", feed],
    queryFn: ({ pageParam }) => getFeed({ pageParam, feed }),
    getNextPageParam: (page) => page.nextCursor,
  });
export const useFollow = () =>
  useMutation({
    mutationFn: ({
      userId,
      following,
    }: {
      userId: string;
      following: boolean;
    }) => followUser(userId, following),
    onSuccess: useRefreshSocial(),
  });
export const useBookmark = () =>
  useMutation({
    mutationFn: ({ postId, saved }: { postId: string; saved: boolean }) =>
      saved ? savePost(postId) : unsavePost(postId),
    onSuccess: useRefreshSocial(),
  });
export const useShare = () =>
  useMutation({ mutationFn: sharePost, onSuccess: useRefreshSocial() });

export const useGetPosts = () =>
  useInfiniteQuery({
    queryKey: [QUERY_KEYS.GET_INFINITE_POSTS],
    queryFn: getInfinitePosts,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
export const useSearchPosts = (searchTerm: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.SEARCH_POSTS, searchTerm],
    queryFn: () => searchPosts(searchTerm),
    enabled: !!searchTerm,
  });
export const useGetRecentPosts = () =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_RECENT_POSTS],
    queryFn: getRecentPosts,
  });
export const useGetPostById = (postId?: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_POST_BY_ID, postId],
    queryFn: () => getPostById(postId),
    enabled: !!postId,
  });
export const useGetUserPosts = (userId?: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USER_POSTS, userId],
    queryFn: () => getUserPosts(userId),
    enabled: !!userId,
  });
export const useGetCurrentUser = () =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_CURRENT_USER],
    queryFn: () => getCurrentUser(),
  });
export const useGetUsers = (limit?: number) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USERS, limit],
    queryFn: () => getUsers(limit),
  });
export const useGetUserById = (userId: string) =>
  useQuery({
    queryKey: [QUERY_KEYS.GET_USER_BY_ID, userId],
    queryFn: () => getUserById(userId),
    enabled: !!userId,
  });

export const useCreatePost = () =>
  useMutation({ mutationFn: createPost, onSuccess: useRefreshSocial() });
export const useUpdatePost = () =>
  useMutation({ mutationFn: updatePost, onSuccess: useRefreshSocial() });
export const useDeletePost = () =>
  useMutation({
    mutationFn: ({ postId }: { postId: string }) => deletePost(postId),
    onSuccess: useRefreshSocial(),
  });
export const useLikePost = () =>
  useMutation({
    mutationFn: ({ postId, liked }: { postId: string; liked: boolean }) =>
      likePost(postId, liked),
    onSuccess: useRefreshSocial(),
  });
export const useSavePost = () =>
  useMutation({
    mutationFn: ({ postId }: { postId: string }) => savePost(postId),
    onSuccess: useRefreshSocial(),
  });
export const useDeleteSavedPost = () =>
  useMutation({ mutationFn: deleteSavedPost, onSuccess: useRefreshSocial() });
export const useUpdateUser = () =>
  useMutation({ mutationFn: updateUser, onSuccess: useRefreshSocial() });
