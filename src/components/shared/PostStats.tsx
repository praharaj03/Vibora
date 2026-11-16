"use client";

import type { PostDocument } from "@/types";
import { usePathname } from "next/navigation";
import { useToast } from "@/components/ui/use-toast";
import {
  useLikePost,
  useSavePost,
  useDeleteSavedPost,
  useGetCurrentUser,
} from "@/lib/react-query/queries";

type PostStatsProps = { post: PostDocument; userId: string };

export default function PostStats({ post, userId }: PostStatsProps) {
  const pathname = usePathname();
  const { toast } = useToast();
  const likes = post.likes.map((user) => user.$id);
  const isLiked = likes.includes(userId);
  const { mutate: likePost, isLoading: isLiking } = useLikePost();
  const { mutate: savePost, isLoading: isSaving } = useSavePost();
  const { mutate: deleteSave, isLoading: isDeletingSave } =
    useDeleteSavedPost();
  const { data: currentUser } = useGetCurrentUser();
  const saved = currentUser?.save.find(
    (record) => record.post.$id === post.$id
  );
  const onError = (error: unknown) =>
    toast({
      title: "Could not save this change",
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });

  return (
    <div
      className={`flex justify-between items-center z-20 ${
        pathname.startsWith("/profile") ? "w-full" : ""
      }`}>
      <div className="flex gap-2 mr-5">
        <button
          type="button"
          aria-label={isLiked ? "Unlike post" : "Like post"}
          aria-pressed={isLiked}
          disabled={isLiking}
          className="cursor-pointer disabled:opacity-50"
          onClick={(event) => {
            event.stopPropagation();
            likePost({ postId: post.$id, liked: !isLiked }, { onError });
          }}>
          <img
            src={isLiked ? "/assets/icons/liked.svg" : "/assets/icons/like.svg"}
            alt=""
            width={20}
            height={20}
          />
        </button>
        <p className="small-medium lg:base-medium">{likes.length}</p>
      </div>
      <button
        type="button"
        aria-label={saved ? "Unsave post" : "Save post"}
        aria-pressed={!!saved}
        disabled={!currentUser || isSaving || isDeletingSave}
        className="cursor-pointer disabled:opacity-50"
        onClick={(event) => {
          event.stopPropagation();
          if (saved) deleteSave(saved.$id, { onError });
          else savePost({ postId: post.$id }, { onError });
        }}>
        <img
          src={saved ? "/assets/icons/saved.svg" : "/assets/icons/save.svg"}
          alt=""
          width={20}
          height={20}
        />
      </button>
    </div>
  );
}
