"use client";
import Link from "next/link";
import { Search, Plus } from "lucide-react";
import { useUserContext } from "@/context/AuthContext";
export default function Topbar() {
  const { user } = useUserContext();
  return (
    <header className="vibora-topbar">
      <Link href="/feed" className="mobile-logo">
        <img
          src="/assets/images/vibora-logo.svg"
          alt="Vibora"
          width={116}
          height={28}
        />
      </Link>
      <div className="topbar-greeting">
        A place to be yourself.<span> Welcome to Vibora.</span>
      </div>
      <div className="topbar-tools">
        <Link href="/explore" className="topbar-search">
          <Search size={17} />
          <span>Find your next interest</span>
        </Link>
        <Link
          href="/create-post"
          className="icon-button"
          aria-label="Create a post">
          <Plus size={22} />
        </Link>
        <Link href={`/profile/${user.id}`} aria-label="Your profile">
          <img
            src={user.imageUrl || "/assets/icons/profile-placeholder.svg"}
            alt=""
            className="avatar"
          />
        </Link>
      </div>
    </header>
  );
}
