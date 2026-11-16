import type { ReactNode } from "react";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import AuthLayout from "@/_auth/AuthLayout";

export const metadata: Metadata = {
  title: "Join the conversation",
  robots: { index: false, follow: false },
};

export default async function PublicAuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { userId } = await auth();
  if (userId) redirect("/feed");

  return <AuthLayout>{children}</AuthLayout>;
}
