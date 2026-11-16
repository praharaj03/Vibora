"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import { useUserContext } from "@/context/AuthContext";
import { useGetUserById } from "@/lib/react-query/queries";
import { Loader } from "@/components/shared";
import FollowButton from "@/components/shared/FollowButton";
import ConnectionsDialog from "@/components/shared/ConnectionsDialog";
export default function Profile({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>(),
    { user } = useUserContext(),
    pathname = usePathname(),
    profile = useGetUserById(id);
  if (profile.isLoading) return <Loader />;
  if (profile.isError || !profile.data)
    return (
      <div className="empty-state" role="alert">
        This profile is unavailable.
      </div>
    );
  const person = profile.data;
  return (
    <main className="profile-page">
      <div className="profile-cover" />
      <section className="profile-intro">
        <div className="profile-top">
          <img
            src={person.imageUrl || "/assets/icons/profile-placeholder.svg"}
            alt={person.name}
            className="profile-avatar"
          />
          {user.id === id ? (
            <Link href={`/update-profile/${id}`} className="secondary-link">
              Edit profile
            </Link>
          ) : (
            <FollowButton user={person} />
          )}
        </div>
        <h1>
          {person.name}
          {person.isDemo && <span className="demo-badge">Demo</span>}
        </h1>
        <p className="muted">@{person.username}</p>
        <p className="profile-bio">
          {person.bio || "Every connection starts with a hello."}
        </p>
        <div className="profile-counts">
          <span className="profile-count">
            <strong>{person.postCount}</strong>
            <span>posts</span>
          </span>
          <ConnectionsDialog
            userId={id}
            kind="followers"
            count={person.followerCount}
          />
          <ConnectionsDialog
            userId={id}
            kind="following"
            count={person.followingCount}
          />
        </div>
        {person.isDemo && (
          <p className="demo-note">
            Fictional demo profile &middot; Sample content for exploring Vibora.
          </p>
        )}
      </section>
      <nav className="feed-tabs" aria-label="Profile posts">
        <Link
          href={`/profile/${id}`}
          aria-current={pathname === `/profile/${id}` ? "page" : undefined}>
          Posts
        </Link>
        {user.id === id && (
          <Link
            href={`/profile/${id}/liked-posts`}
            aria-current={
              pathname.endsWith("/liked-posts") ? "page" : undefined
            }>
            Liked posts <span className="muted">&middot; Only you</span>
          </Link>
        )}
      </nav>
      {children}
    </main>
  );
}
