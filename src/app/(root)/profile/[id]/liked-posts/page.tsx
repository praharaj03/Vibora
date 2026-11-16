"use client";

import { useParams } from "next/navigation";
import LikedPosts from "@/_root/pages/LikedPosts";
import { useUserContext } from "@/context/AuthContext";

export default function ProfileLikedPosts() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUserContext();

  if (user.id !== id) return <p>Liked posts are private.</p>;

  return <LikedPosts />;
}
