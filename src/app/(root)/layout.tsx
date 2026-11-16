import type { ReactNode } from "react";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import RootLayout from "@/_root/RootLayout";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  return <RootLayout>{children}</RootLayout>;
}
