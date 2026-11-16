"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, ArrowUpRight, Flame } from "lucide-react";
import { useUserContext } from "@/context/AuthContext";
import { useFeed, useGetUsers } from "@/lib/react-query/queries";
import { getTrending } from "@/lib/api";
import { PostCard, UserCard, Loader } from "@/components/shared";
export default function Home() {
  const [feed, setFeed] = useState<"discover" | "following">("discover");
  const { user } = useUserContext(),
    posts = useFeed(feed),
    creators = useGetUsers(6),
    trending = useQuery({ queryKey: ["trending"], queryFn: getTrending });
  const documents = posts.data?.pages.flatMap((page) => page.documents) || [];
  return (
    <div className="feed-layout">
      <main className="feed-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">YOUR DAILY CONNECTION</p>
            <h1>Your corner of the internet.</h1>
            <p className="muted">
              Good people. Fresh perspectives. Real moments.
            </p>
          </div>
          <span className="live-pill">
            <span /> Community feed
          </span>
        </div>
        <Link href="/create-post" className="compose-prompt">
          <img
            src={user.imageUrl || "/assets/icons/profile-placeholder.svg"}
            alt=""
            className="avatar"
          />
          <span>What&apos;s on your mind, {user.name.split(" ")[0]}?</span>
          <ImagePlus size={22} />
        </Link>
        <div className="feed-tabs" role="tablist" aria-label="Feed">
          <button
            type="button"
            role="tab"
            aria-selected={feed === "discover"}
            onClick={() => setFeed("discover")}>
            For you
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feed === "following"}
            onClick={() => setFeed("following")}>
            Following
          </button>
          <span>Make yourself at home.</span>
        </div>
        {posts.isLoading ? (
          <Loader />
        ) : posts.isError ? (
          <div className="empty-state" role="alert">
            <p>We couldn&apos;t load your feed.</p>
            <button type="button" onClick={() => void posts.refetch()}>
              Try again
            </button>
          </div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <h2>
              {feed === "following"
                ? "Your people, your feed."
                : "Start a conversation."}
            </h2>
            <p>
              {feed === "following"
                ? "Follow a few creators to see their latest moments here."
                : "Share your first moment with the community."}
            </p>
            <Link
              href={feed === "following" ? "/all-users" : "/create-post"}
              className="primary-link">
              {feed === "following" ? "Find your people" : "Create a post"}
            </Link>
          </div>
        ) : (
          <ul className="feed-posts">
            {documents.map((post) => (
              <li key={post.$id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
        )}
        {posts.hasNextPage && (
          <button
            type="button"
            className="load-more"
            disabled={posts.isFetchingNextPage}
            onClick={() => void posts.fetchNextPage()}>
            {posts.isFetchingNextPage ? "Loading..." : "More moments"}
          </button>
        )}
      </main>
      <aside className="feed-aside">
        <section className="community-note">
          <span className="eyebrow">A LITTLE MORE YOU</span>
          <h2>
            Find your people.
            <br />
            Share your world.
          </h2>
          <p>A space for the things that make you, you.</p>
          <Link href="/create-post">
            Share a moment <ArrowUpRight size={17} />
          </Link>
        </section>
        <section className="aside-section">
          <div className="aside-heading">
            <h2>People to discover</h2>
            <Link href="/all-users">See all</Link>
          </div>
          {creators.isLoading ? (
            <Loader />
          ) : creators.isError ? (
            <p className="muted">People are unavailable right now.</p>
          ) : (
            creators.data?.documents
              .filter((c) => c.$id !== user.id)
              .slice(0, 5)
              .map((c) => <UserCard key={c.$id} user={c} />)
          )}
        </section>
        <section className="aside-section">
          <h2 className="inline-heading">
            <Flame size={18} /> In the conversation
          </h2>
          {trending.data?.map((item, index) => (
            <Link
              className="trending-link"
              key={item.tag}
              href={`/explore?q=${encodeURIComponent(item.tag)}`}>
              <span className="muted">0{index + 1}</span>
              <div>
                <strong>#{item.tag}</strong>
                <p className="muted">{item.count} posts</p>
              </div>
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </section>
        <p className="aside-footer">
          Vibora &copy; {new Date().getFullYear()} &middot; Made for connection.
          <br />
          Profiles marked Demo are fictional sample members.
        </p>
      </aside>
    </div>
  );
}
