"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, PlusCircle, Users, Bookmark } from "lucide-react";
export default function Bottombar() {
  const pathname = usePathname();
  return (
    <nav className="vibora-mobile-nav" aria-label="Mobile navigation">
      {[
        { href: "/feed", label: "Home", Icon: Home },
        { href: "/explore", label: "Discover", Icon: Compass },
        { href: "/create-post", label: "Create", Icon: PlusCircle },
        { href: "/all-users", label: "People", Icon: Users },
        { href: "/saved", label: "Saved", Icon: Bookmark },
      ].map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}>
          <Icon size={21} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
