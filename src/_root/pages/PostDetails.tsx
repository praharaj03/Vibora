"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useGetPostById, useDeletePost } from "@/lib/react-query/queries";
import { useUserContext } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Loader, PostCard } from "@/components/shared";
import CommentThread from "@/components/shared/CommentThread";
export default function PostDetails() {
  const { id } = useParams<{ id: string }>(),
    router = useRouter(),
    { user } = useUserContext(),
    { toast } = useToast();
  const post = useGetPostById(id),
    deletion = useDeletePost(),
    [confirm, setConfirm] = useState(false);
  return (
    <main className="detail-page">
      <Link href="/feed" className="back-link">
        <ArrowLeft size={18} /> Back to feed
      </Link>
      {post.isLoading ? (
        <Loader />
      ) : post.isError || !post.data ? (
        <div className="empty-state" role="alert">
          This post is unavailable.
        </div>
      ) : (
        <>
          <PostCard post={post.data} />
          <CommentThread postId={id} />
          {post.data.creator.$id === user.id && (
            <div className="delete-post-area">
              {confirm ? (
                <>
                  <p>Delete this post and its comments?</p>
                  <button
                    type="button"
                    className="danger-button"
                    disabled={deletion.isLoading}
                    onClick={() =>
                      deletion.mutate(
                        { postId: id },
                        {
                          onSuccess: () => router.push("/feed"),
                          onError: (error) =>
                            toast({
                              title: "Could not delete post",
                              description:
                                error instanceof Error
                                  ? error.message
                                  : "Try again.",
                              variant: "destructive",
                            }),
                        }
                      )
                    }>
                    {deletion.isLoading ? "Deleting..." : "Delete post"}
                  </button>
                  <button type="button" onClick={() => setConfirm(false)}>
                    Keep post
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="muted inline-heading"
                  onClick={() => setConfirm(true)}>
                  <Trash2 size={16} /> Delete this post
                </button>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
