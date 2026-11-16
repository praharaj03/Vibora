"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import useDebounce from "@/hooks/useDebounce";
import { useGetPosts, useSearchPosts } from "@/lib/react-query/queries";
import { GridPostList, Loader } from "@/components/shared";
export default function Explore() {
  const params = useSearchParams(),
    [search, setSearch] = useState(params.get("q") || ""),
    debounced = useDebounce(search.trim(), 350),
    posts = useGetPosts(),
    results = useSearchPosts(debounced);
  const searching = !!debounced,
    loading = searching ? results.isFetching : posts.isLoading,
    error = searching ? results.isError : posts.isError,
    documents = searching
      ? results.data?.documents
      : posts.data?.pages.flatMap((p) => p.documents);
  return (
    <main className="discovery-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">WANDER A LITTLE</p>
          <h1>Discover something good.</h1>
          <p className="muted">A new perspective is just a scroll away.</p>
        </div>
      </div>
      <div className="social-search">
        <Search size={20} />
        <label htmlFor="post-search" className="sr-only">
          Search posts and tags
        </label>
        <input
          id="post-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search moments, interests, and tags..."
        />
      </div>
      <h2 className="section-title">
        {searching ? `Results for "${debounced}"` : "Fresh from the community"}
      </h2>
      {loading ? (
        <Loader />
      ) : error ? (
        <div className="empty-state" role="alert">
          <p>Couldn&apos;t load posts.</p>
          <button
            type="button"
            onClick={() =>
              void (searching ? results.refetch() : posts.refetch())
            }>
            Try again
          </button>
        </div>
      ) : !documents?.length ? (
        <p className="empty-state">No moments found. Try another interest.</p>
      ) : (
        <GridPostList posts={documents} />
      )}{" "}
      {!searching && posts.hasNextPage && (
        <button
          type="button"
          className="load-more"
          disabled={posts.isFetchingNextPage}
          onClick={() => void posts.fetchNextPage()}>
          Explore more
        </button>
      )}
    </main>
  );
}
