import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/server/mongodb";
import { SocialStore } from "@/lib/server/social";
import { ApiError } from "@/lib/server/errors";
import { absoluteUrl, serializeJsonLd } from "@/lib/seo";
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
const excerpt = (text: string, limit: number) => {
  const value = text.replace(/\s+/g, " ").trim();
  return value.length <= limit
    ? value
    : value.slice(0, limit - 3).trimEnd() + "...";
};
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).id);
  const title = `${post.creator.name}: ${excerpt(post.caption, 45)} | Vibora`;
  const description = excerpt(post.caption, 160);
  const url = absoluteUrl(`/p/${post.$id}`);
  const image =
    post.mediaType === "image" && post.imageUrl
      ? { url: post.imageUrl, alt: excerpt(post.caption, 180) }
      : {
          url: absoluteUrl("/og"),
          width: 1200,
          height: 630,
          alt: "Vibora - Share your world. Find your people.",
        };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: {
      index: !post.creator.isDemo,
      follow: true,
      googleBot: {
        index: !post.creator.isDemo,
        follow: true,
        "max-image-preview": "large",
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Vibora",
      locale: "en_US",
      type: "article",
      publishedTime: post.$createdAt,
      modifiedTime: post.$updatedAt,
      tags: post.tags,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}
export default async function SharedPost({ params }: Props) {
  const post = await load((await params).id);
  const url = absoluteUrl(`/p/${post.$id}`);
  const structured = {
    "@context": "https://schema.org",
    "@type": "SocialMediaPosting",
    "@id": url + "#post",
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: `${post.creator.name}: ${excerpt(post.caption, 90)}`,
    articleBody: post.caption,
    datePublished: post.$createdAt,
    dateModified: post.$updatedAt,
    author: {
      "@type": "Person",
      name: post.creator.name,
      identifier: post.creator.username,
    },
    publisher: { "@type": "Organization", name: "Vibora", url: absoluteUrl() },
    ...(post.mediaType === "image" && post.imageUrl
      ? { image: [post.imageUrl] }
      : {}),
    ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
    commentCount: post.commentCount,
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "LikeAction" },
        userInteractionCount: post.likeCount,
      },
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "CommentAction" },
        userInteractionCount: post.commentCount,
      },
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "ShareAction" },
        userInteractionCount: post.shareCount,
      },
    ],
  };
  return (
    <main className="share-page">
      {!post.creator.isDemo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structured) }}
        />
      )}
      <nav className="share-nav" aria-label="Vibora">
        <Link href="/">
          <img
            src="/assets/images/vibora-logo.svg"
            alt="Vibora"
            width={142}
            height={32}
          />
        </Link>
        <Link href="/sign-in" prefetch={false}>
          Open Vibora
        </Link>
      </nav>
      <p className="muted text-sm mb-2">A moment worth sharing.</p>
      <h1>{post.creator.name} on Vibora</h1>
      <article className="social-post">
        <header className="social-post-header">
          <div className="creator-link">
            <img
              src={
                post.creator.imageUrl || "/assets/icons/profile-placeholder.svg"
              }
              alt=""
              className="avatar"
              width={40}
              height={40}
            />
            <div>
              <span className="creator-name">{post.creator.name}</span>
              {post.creator.isDemo && <span className="demo-badge">Demo</span>}
              <p className="muted">
                @{post.creator.username} &middot;{" "}
                <time dateTime={post.$createdAt}>
                  {new Date(post.$createdAt).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "Asia/Kolkata",
                  })}
                </time>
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
        <Link href="/sign-up" prefetch={false} className="primary-link">
          Find your people
        </Link>
      </section>
    </main>
  );
}
