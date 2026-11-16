"use client";
import { useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { getConnections } from "@/lib/api";
import UserCard from "./UserCard";
export default function ConnectionsDialog({
  userId,
  kind,
  count,
}: {
  userId: string;
  kind: "followers" | "following";
  count: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [open, setOpen] = useState(false);
  const people = useInfiniteQuery({
    queryKey: ["connections", userId, kind],
    queryFn: ({ pageParam }) => getConnections(userId, kind, pageParam),
    getNextPageParam: (page) => page.nextCursor,
    enabled: open,
  });
  return (
    <>
      <button
        type="button"
        className="profile-count"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}>
        <strong>{count.toLocaleString()}</strong>
        <span>{kind}</span>
      </button>
      <dialog
        aria-label={kind === "followers" ? "Followers" : "Following"}
        ref={dialog}
        className="connections-dialog"
        onClose={() => setOpen(false)}>
        <div className="aside-heading">
          <h2>{kind === "followers" ? "Followers" : "Following"}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}>
            <X size={22} />
          </button>
        </div>
        {people.isLoading ? (
          <p>Loading people...</p>
        ) : people.isError ? (
          <p role="alert">Couldn&apos;t load people. Close and try again.</p>
        ) : people.data?.pages[0].documents.length === 0 ? (
          <p className="muted">No {kind} yet.</p>
        ) : (
          people.data?.pages
            .flatMap((p) => p.documents)
            .map((person) => <UserCard key={person.$id} user={person} />)
        )}
        {people.hasNextPage && (
          <button
            type="button"
            className="load-more"
            disabled={people.isFetchingNextPage}
            onClick={() => void people.fetchNextPage()}>
            Load more
          </button>
        )}
      </dialog>
    </>
  );
}
