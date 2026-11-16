"use client";
import Link from "next/link";
import type { UserSummary } from "@/types";
import FollowButton from "./FollowButton";
export default function UserCard({ user }: { user: UserSummary }) {
  return (
    <article className="people-card">
      <Link href={`/profile/${user.$id}`} className="people-identity">
        <img
          src={user.imageUrl || "/assets/icons/profile-placeholder.svg"}
          alt=""
          className="avatar"
          loading="lazy"
        />
        <div>
          <strong>{user.name}</strong>
          {user.isDemo && <span className="demo-badge">Demo</span>}
          <p className="muted">@{user.username}</p>
          <small className="muted">
            {user.followerCount.toLocaleString()} followers
          </small>
        </div>
      </Link>
      <FollowButton user={user} />
    </article>
  );
}
