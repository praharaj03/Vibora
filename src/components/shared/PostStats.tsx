"use client";
import Link from "next/link";
import { Heart, MessageCircle, Send, Bookmark } from "lucide-react";
import type { PostDocument } from "@/types";
import { useLikePost, useBookmark, useShare } from "@/lib/react-query/queries";
import { useToast } from "@/components/ui/use-toast";
export default function PostStats({
  post,
}: {
  post: PostDocument;
  userId?: string;
}) {
  const like = useLikePost(),
    bookmark = useBookmark(),
    share = useShare();
  const { toast } = useToast();
  const onError = (error: unknown) =>
    toast({
      title: "Could not save this change",
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });
  async function handleShare() {
    try {
      const url = `${window.location.origin}/p/${post.$id}`;
      if (navigator.share)
        await navigator.share({
          title: `${post.creator.name} on Vibora`,
          text: post.caption.slice(0, 120),
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        toast({ title: "Post link copied" });
      }
      await share.mutateAsync(post.$id);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        onError(error);
    }
  }
  return (
    <div className="social-actions">
      <button
        type="button"
        aria-label={post.isLiked ? "Unlike post" : "Like post"}
        aria-pressed={post.isLiked}
        disabled={like.isLoading}
        className={post.isLiked ? "is-liked" : ""}
        onClick={() =>
          like.mutate({ postId: post.$id, liked: !post.isLiked }, { onError })
        }>
        <Heart size={20} fill={post.isLiked ? "currentColor" : "none"} />
        <span>{post.likeCount}</span>
      </button>
      <Link
        href={`/posts/${post.$id}#comments`}
        aria-label={`${post.commentCount} comments`}>
        <MessageCircle size={20} />
        <span>{post.commentCount}</span>
      </Link>
      <button
        type="button"
        aria-label="Share post"
        disabled={share.isLoading}
        onClick={handleShare}>
        <Send size={19} />
        <span>{post.shareCount}</span>
      </button>
      <button
        type="button"
        className="bookmark-action"
        aria-label={post.isSaved ? "Unsave post" : "Save post"}
        aria-pressed={post.isSaved}
        disabled={bookmark.isLoading}
        onClick={() =>
          bookmark.mutate(
            { postId: post.$id, saved: !post.isSaved },
            { onError }
          )
        }>
        <Bookmark size={20} fill={post.isSaved ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
