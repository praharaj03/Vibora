import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/server/mongodb";
import { SocialStore } from "@/lib/server/social";
import { ApiError } from "@/lib/server/errors";
import Media from "@/components/shared/Media";
export const dynamic = "force-dynamic";
const load = cache(async (id: string) => {
  try {
    return await new SocialStore(await getDatabase()).getPost(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error && typeof error === "object" && "issues" in error) notFound();
    throw error;
  }
});
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).id);
  return {
    title: `${post.creator.name} on Vibora`,
    description: post.caption.slice(0, 160),
    openGraph: {
      title: `${post.creator.name} on Vibora`,
      description: post.caption.slice(0, 160),
      type: "article",
      ...(post.mediaType === "image" && post.imageUrl
        ? { images: [post.imageUrl] }
        : {}),
    },
    twitter: {
      card: post.mediaType === "image" ? "summary_large_image" : "summary",
      title: `${post.creator.name} on Vibora`,
      description: post.caption.slice(0, 160),
    },
  };
}
export default async function SharedPost({ params }: Props) {
  const post = await load((await params).id);
  return (
    <main className="share-page">
      <nav className="share-nav">
        <Link href="/">
          <img
            src="/assets/images/vibora-logo.svg"
            alt="Vibora"
            width={142}
            height={32}
          />
        </Link>
        <Link href="/sign-in">Open Vibora</Link>
      </nav>
      <h1>A moment worth sharing.</h1>
      <article className="social-post">
        <header className="social-post-header">
          <div className="creator-link">
            <img
              src={
                post.creator.imageUrl || "/assets/icons/profile-placeholder.svg"
              }
              alt=""
              className="avatar"
            />
            <div>
              <span className="creator-name">{post.creator.name}</span>
              {post.creator.isDemo && <span className="demo-badge">Demo</span>}
              <p className="muted">
                @{post.creator.username} &middot;{" "}
                {new Date(post.$createdAt).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })}
              </p>
            </div>
          </div>
        </header>
        <div className="social-caption">
          <p>{post.caption}</p>
          <p className="post-tags">{post.tags.map((t) => "#" + t).join(" ")}</p>
        </div>
        <Media post={post} />
        <div className="share-counts">
          <span>{post.likeCount} likes</span>
          <span>{post.commentCount} comments</span>
          <span>{post.shareCount} shares</span>
        </div>
      </article>
      <section className="share-join">
        <h2>There&apos;s more to the conversation.</h2>
        <p>Join Vibora to connect, follow, and share your own moments.</p>
        <Link href="/sign-up" className="primary-link">
          Find your people
        </Link>
      </section>
    </main>
  );
}
