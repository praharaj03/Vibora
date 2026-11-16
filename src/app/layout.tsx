import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/ui/themes";

import Providers from "./providers";
import "@/globals.css";
import "@/social.css";

export const metadata: Metadata = {
  title: "Vibora",
  applicationName: "Vibora",
  description:
    "Share photos, discover creators, and connect with friends on Vibora.",
  icons: { icon: { url: "/assets/icons/favicon.svg", type: "image/svg+xml" } },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
          appearance={{
            theme: dark,
            variables: {
              colorPrimary: "#877EFF",
              colorBackground: "#09090A",
              colorForeground: "#FFFFFF",
              colorMutedForeground: "#7878A3",
              colorInput: "#1F1F22",
              colorInputForeground: "#FFFFFF",
              colorDanger: "#FF5A5A",
              borderRadius: "0.75rem",
              fontFamily: "Inter, sans-serif",
            },
          }}>
          <Providers>
            <div className="flex min-h-screen w-full">{children}</div>
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
