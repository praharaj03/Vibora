import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import AuthLayout from "@/_auth/AuthLayout";

export default async function PublicAuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { userId } = await auth();
  if (userId) redirect("/");

  return <AuthLayout>{children}</AuthLayout>;
}
