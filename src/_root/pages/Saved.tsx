"use client";
import { useGetCurrentUser } from "@/lib/react-query/queries";
import { GridPostList, Loader } from "@/components/shared";
export default function Saved() {
  const profile = useGetCurrentUser();
  return (
    <main className="discovery-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORTH KEEPING</p>
          <h1>Your saved moments.</h1>
          <p className="muted">
            A little collection of things you love. Only you can see it.
          </p>
        </div>
      </div>
      {profile.isLoading ? (
        <Loader />
      ) : profile.isError ? (
        <div className="empty-state" role="alert">
          <p>Couldn&apos;t load saved posts.</p>
          <button type="button" onClick={() => void profile.refetch()}>
            Try again
          </button>
        </div>
      ) : !profile.data?.save.length ? (
        <p className="empty-state">
          Tap the bookmark on a post to keep it here.
        </p>
      ) : (
        <GridPostList posts={profile.data.save.map((s) => s.post)} />
      )}
    </main>
  );
}
