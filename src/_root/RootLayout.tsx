"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useUserContext } from "@/context/AuthContext";
import Loader from "@/components/shared/Loader";
import { UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

import Topbar from "@/components/shared/Topbar";
import Bottombar from "@/components/shared/Bottombar";
import LeftSidebar from "@/components/shared/LeftSidebar";

const RootLayout = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const {
    isAuthenticated,
    isLoading,
    isProfileReady,
    profileError,
    retryProfile,
    signOut,
  } = useUserContext();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/sign-in");
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex-center w-full h-full">
        <Loader />
      </div>
    );
  }

  if (!isProfileReady) {
    return (
      <section className="flex-center min-h-screen w-full px-6">
        <div
          className="flex max-w-md flex-col items-center gap-6 text-center"
          role="status">
          <img
            src="/assets/images/vibora-logo.svg"
            alt="Vibora"
            width={171}
            height={36}
          />
          <UserButton />
          <h1 className="h3-bold">You&apos;re signed in to Vibora</h1>
          <p className="text-light-3">
            {profileError || "We couldn't load your profile. Please try again."}
          </p>
          <div className="flex gap-4">
            <Button onClick={retryProfile} className="shad-button_primary">
              Retry
            </Button>
            <Button
              onClick={() => void signOut()}
              className="shad-button_dark_4">
              Sign out
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="vibora-app">
      <LeftSidebar />
      <div className="vibora-workspace">
        <Topbar />
        <section className="vibora-content">{children}</section>
      </div>
      <Bottombar />
    </div>
  );
};

export default RootLayout;
