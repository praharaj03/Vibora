"use client";
import { useState } from "react";
import Link from "next/link";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { Send, Trash2 } from "lucide-react";
import { getComments, addComment, deleteComment } from "@/lib/api";
import { useRefreshSocial } from "@/lib/react-query/queries";
import { useUserContext } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { multiFormatDateString } from "@/lib/utils";
export default function CommentThread({ postId }: { postId: string }) {
  const [body, setBody] = useState(""),
    { user } = useUserContext(),
    { toast } = useToast(),
    refresh = useRefreshSocial();
  const comments = useInfiniteQuery({
    queryKey: ["comments", postId],
    queryFn: ({ pageParam }) => getComments(postId, pageParam),
    getNextPageParam: (page) => page.nextCursor,
  });
  const onError = (error: unknown) =>
    toast({
      title: "Could not update comments",
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });
  const add = useMutation({
    mutationFn: () => addComment(postId, body),
    onSuccess: () => {
      setBody("");
      void refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: deleteComment,
    onSuccess: refresh,
    onError,
  });
  return (
    <section id="comments" className="comment-thread">
      <h2>Conversation</h2>
      <form
        className="comment-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) add.mutate();
        }}>
        <img
          className="avatar"
          src={user.imageUrl || "/assets/icons/profile-placeholder.svg"}
          alt=""
        />
        <label className="sr-only" htmlFor="comment-body">
          Write a comment
        </label>
        <textarea
          id="comment-body"
          placeholder="Add to the conversation..."
          maxLength={1000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
        <button
          type="submit"
          className="icon-button"
          aria-label="Post comment"
          disabled={add.isLoading || !body.trim()}>
          <Send size={20} />
        </button>
      </form>
      {comments.isLoading ? (
        <p className="muted">Loading comments...</p>
      ) : comments.isError ? (
        <div role="alert">
          <p>Couldn&apos;t load comments.</p>
          <button type="button" onClick={() => void comments.refetch()}>
            Try again
          </button>
        </div>
      ) : !comments.data?.pages[0].documents.length ? (
        <p className="muted">Be the first to leave a comment.</p>
      ) : (
        <ul>
          {comments.data.pages
            .flatMap((page) => page.documents)
            .map((comment) => (
              <li key={comment.$id} className="comment-row">
                <Link href={`/profile/${comment.author.$id}`}>
                  <img
                    className="avatar"
                    src={
                      comment.author.imageUrl ||
                      "/assets/icons/profile-placeholder.svg"
                    }
                    alt={comment.author.name}
                    loading="lazy"
                  />
                </Link>
                <div className="comment-content">
                  <Link href={`/profile/${comment.author.$id}`}>
                    <strong>{comment.author.name}</strong>
                  </Link>
                  {comment.author.isDemo && (
                    <span className="demo-badge">Demo</span>
                  )}
                  <time className="muted">
                    {multiFormatDateString(comment.$createdAt)}
                  </time>
                  <p>{comment.body}</p>
                </div>
                {comment.canDelete && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Delete comment"
                    disabled={remove.isLoading}
                    onClick={() => remove.mutate(comment.$id)}>
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            ))}
        </ul>
      )}
      {comments.hasNextPage && (
        <button
          className="load-more"
          type="button"
          disabled={comments.isFetchingNextPage}
          onClick={() => void comments.fetchNextPage()}>
          More comments
        </button>
      )}
    </section>
  );
}
