"use client";
import Link from "next/link";
import { Pencil, MapPin } from "lucide-react";
import type { PostDocument } from "@/types";
import { useUserContext } from "@/context/AuthContext";
import { multiFormatDateString } from "@/lib/utils";
import PostStats from "./PostStats";
import Media from "./Media";
export default function PostCard({ post }: { post: PostDocument }) {
  const { user } = useUserContext();
  return (
    <article className="social-post">
      <header className="social-post-header">
        <Link href={`/profile/${post.creator.$id}`} className="creator-link">
          <img
            src={
              post.creator.imageUrl || "/assets/icons/profile-placeholder.svg"
            }
            alt=""
            className="avatar"
            loading="lazy"
          />
          <div>
            <span className="creator-name">{post.creator.name}</span>
            {post.creator.isDemo && <span className="demo-badge">Demo</span>}
            <p className="muted">
              @{post.creator.username} <span aria-hidden="true">&middot;</span>{" "}
              {multiFormatDateString(post.$createdAt)}
            </p>
          </div>
        </Link>
        {user.id === post.creator.$id && (
          <Link
            href={`/update-post/${post.$id}`}
            className="icon-button"
            aria-label="Edit post">
            <Pencil size={18} />
          </Link>
        )}
      </header>
      <div className="social-caption">
        <Link href={`/posts/${post.$id}`}>
          <p>{post.caption}</p>
        </Link>
        {post.tags.length > 0 && (
          <div className="post-tags">
            {post.tags.map((tag) => (
              <Link key={tag} href={`/explore?q=${encodeURIComponent(tag)}`}>
                #{tag}
              </Link>
            ))}
          </div>
        )}
        {post.location && (
          <p className="post-location">
            <MapPin size={12} />
            {post.location}
          </p>
        )}
      </div>
      <Media post={post} />
      <PostStats post={post} />
      {post.commentCount > 0 && (
        <Link className="view-comments" href={`/posts/${post.$id}#comments`}>
          View all {post.commentCount} comments
        </Link>
      )}
    </article>
  );
}
