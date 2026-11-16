import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";
import RootLayout from "@/_root/RootLayout";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  return <RootLayout>{children}</RootLayout>;
}
