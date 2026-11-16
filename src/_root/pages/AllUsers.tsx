"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import useDebounce from "@/hooks/useDebounce";
import { searchUsers } from "@/lib/api";
import { UserCard, Loader } from "@/components/shared";
export default function AllUsers() {
  const [search, setSearch] = useState(""),
    debounced = useDebounce(search, 350),
    people = useQuery({
      queryKey: ["people", debounced],
      queryFn: () => searchUsers(debounced),
    });
  return (
    <main className="discovery-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">BETTER TOGETHER</p>
          <h1>Find your people.</h1>
          <p className="muted">
            Follow curious minds and make your feed your own.
          </p>
        </div>
      </div>
      <div className="social-search">
        <Search size={20} />
        <label className="sr-only" htmlFor="people-search">
          Search people
        </label>
        <input
          id="people-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or username..."
        />
      </div>
      {people.isLoading ? (
        <Loader />
      ) : people.isError ? (
        <div className="empty-state" role="alert">
          <p>People are unavailable right now.</p>
          <button type="button" onClick={() => void people.refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="muted directory-count">
            {people.data?.documents.length} people to discover &middot; Demo
            profiles are fictional.
          </p>
          <ul className="people-grid">
            {people.data?.documents.map((person) => (
              <li key={person.$id}>
                <UserCard user={person} />
              </li>
            ))}
          </ul>
          {!people.data?.documents.length && (
            <p className="empty-state">No people found.</p>
          )}
        </>
      )}
    </main>
  );
}
