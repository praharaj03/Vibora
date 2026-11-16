"use client";
import type { PostDocument } from "@/types";
import PostCard from "./PostCard";
export default function GridPostList({
  posts,
}: {
  posts: PostDocument[];
  showUser?: boolean;
  showStats?: boolean;
}) {
  return (
    <ul className="social-post-grid">
      {posts.map((post) => (
        <li key={post.$id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  );
}
