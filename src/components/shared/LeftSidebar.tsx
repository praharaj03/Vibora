"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Users,
  Bookmark,
  Plus,
  LogOut,
  UserRound,
} from "lucide-react";
import { useUserContext } from "@/context/AuthContext";
export default function LeftSidebar() {
  const pathname = usePathname(),
    { user, signOut } = useUserContext();
  const links = [
    { href: "/feed", label: "Home", Icon: Home },
    { href: "/explore", label: "Discover", Icon: Compass },
    { href: "/all-users", label: "People", Icon: Users },
    { href: "/saved", label: "Saved", Icon: Bookmark },
    { href: `/profile/${user.id}`, label: "My profile", Icon: UserRound },
  ];
  return (
    <aside className="vibora-sidebar">
      <Link href="/feed" className="sidebar-logo">
        <img
          src="/assets/images/vibora-logo.svg"
          alt="Vibora"
          width={146}
          height={34}
        />
      </Link>
      <p className="sidebar-label">YOUR SPACE</p>
      <nav aria-label="Main navigation">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}>
            <Icon size={22} />
            <span>{label}</span>
            {pathname === href && <span className="active-dot" />}
          </Link>
        ))}
      </nav>
      <Link href="/create-post" className="new-post-button">
        <Plus size={21} /> Create a post
      </Link>
      <div className="sidebar-bottom">
        <div className="sidebar-quote">
          <span>
            Less noise.
            <br />
            More connection.
          </span>
          <p>Make a little room for your world.</p>
        </div>
        <Link href={`/profile/${user.id}`} className="sidebar-profile">
          <img
            src={user.imageUrl || "/assets/icons/profile-placeholder.svg"}
            alt=""
            className="avatar"
          />
          <div>
            <strong>{user.name}</strong>
            <p>@{user.username}</p>
          </div>
        </Link>
        <button
          type="button"
          className="signout-button"
          onClick={() => void signOut()}>
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </aside>
  );
}
