"use client";

import { useClerk, useUser, useAuth } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import type { IUser } from "@/types";
import { getCurrentUser } from "@/lib/api";

export const INITIAL_USER: IUser = {
  id: "",
  name: "",
  username: "",
  email: "",
  imageUrl: "",
  bio: "",
};

type UserContext = {
  user: IUser;
  setUser: Dispatch<SetStateAction<IUser>>;
  isLoading: boolean;
  isAuthenticated: boolean;
  isProfileReady: boolean;
  profileError: string | null;
  retryProfile: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<UserContext | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const { sessionId } = useAuth();
  const { signOut: clerkSignOut } = useClerk();
  const queryClient = useQueryClient();
  const [override, setOverride] = useState<{
    clerkId: string;
    user: IUser;
  } | null>(null);
  const profile = useQuery({
    queryKey: ["clerk-profile", clerkUser?.id, sessionId],
    queryFn: ({ signal }) => getCurrentUser(signal),
    enabled: isLoaded && !!isSignedIn,
    retry: false,
    staleTime: Infinity,
    cacheTime: 0,
    refetchOnWindowFocus: false,
  });

  const document = profile.data;
  const baseUser: IUser = document
    ? {
        id: document.$id,
        name: document.name,
        username: document.username,
        email: document.email,
        imageUrl: document.imageUrl,
        bio: document.bio || "",
      }
    : {
        id: clerkUser?.id || "",
        name: clerkUser?.fullName || clerkUser?.username || "Vibora member",
        username: clerkUser?.username || "",
        email: clerkUser?.primaryEmailAddress?.emailAddress || "",
        imageUrl: clerkUser?.imageUrl || "",
        bio: "",
      };
  const user = isSignedIn
    ? override?.clerkId === clerkUser.id
      ? override.user
      : baseUser
    : INITIAL_USER;

  const setUser: Dispatch<SetStateAction<IUser>> = (value) => {
    setOverride({
      clerkId: clerkUser?.id || "",
      user: typeof value === "function" ? value(user) : value,
    });
  };

  const signOut = async () => {
    await queryClient.cancelQueries();

    setOverride(null);
    queryClient.clear();
    await clerkSignOut({ redirectUrl: "/sign-in" });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: !!isSignedIn,
        isLoading: !isLoaded || (!!isSignedIn && profile.isLoading),
        isProfileReady: !!isSignedIn && !!document && !profile.isError,
        profileError:
          profile.error instanceof Error ? profile.error.message : null,
        retryProfile: () => {
          void profile.refetch();
        },
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useUserContext = () => {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useUserContext must be used within AuthProvider");
  return context;
};
