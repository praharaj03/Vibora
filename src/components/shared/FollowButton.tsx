"use client";
import type { UserSummary } from "@/types";
import { useUserContext } from "@/context/AuthContext";
import { useFollow } from "@/lib/react-query/queries";
import { useToast } from "@/components/ui/use-toast";
export default function FollowButton({ user }: { user: UserSummary }) {
  const { user: actor } = useUserContext(),
    mutation = useFollow(),
    { toast } = useToast();
  if (actor.id === user.$id) return null;
  return (
    <button
      type="button"
      className={user.isFollowing ? "follow-button following" : "follow-button"}
      aria-pressed={user.isFollowing}
      disabled={mutation.isLoading}
      onClick={() =>
        mutation.mutate(
          { userId: user.$id, following: !user.isFollowing },
          {
            onError: (error) =>
              toast({
                title: "Could not change follow",
                description:
                  error instanceof Error ? error.message : "Please try again.",
                variant: "destructive",
              }),
          }
        )
      }>
      {mutation.isLoading
        ? "Updating..."
        : user.isFollowing
        ? "Following"
        : "Follow"}
    </button>
  );
}
