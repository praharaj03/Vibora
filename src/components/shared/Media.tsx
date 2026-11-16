import type { PostDocument } from "@/types";
export default function Media({
  post,
  className = "social-media",
}: {
  post: PostDocument;
  className?: string;
}) {
  if (!post.imageUrl) return null;
  return post.mediaType === "video" ? (
    <video
      src={post.imageUrl}
      className={className}
      controls
      playsInline
      preload="metadata"
      aria-label={post.caption.slice(0, 100)}
    />
  ) : (
    <img
      src={post.imageUrl}
      alt={post.caption.slice(0, 180)}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}
