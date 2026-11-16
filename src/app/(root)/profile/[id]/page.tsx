"use client";

import { useParams } from "next/navigation";
import { GridPostList, Loader } from "@/components/shared";
import { useGetUserById } from "@/lib/react-query/queries";

export default function ProfilePosts() {
  const { id } = useParams<{ id: string }>();
  const { data: user } = useGetUserById(id);

  if (!user) return <Loader />;

  return <GridPostList posts={user.posts} showUser={false} />;
}
