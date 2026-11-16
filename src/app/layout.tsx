import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/ui/themes";

import Providers from "./providers";
import {
  SITE_NAME,
  SITE_TITLE,
  SITE_DESCRIPTION,
  SITE_URL,
  absoluteUrl,
} from "@/lib/seo";
import "@/globals.css";
import "@/social.css";
import "@/landing.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s | Vibora" },
  applicationName: SITE_NAME,
  description: SITE_DESCRIPTION,
  creator: "praharaj03",
  category: "social networking",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: absoluteUrl("/og"),
        width: 1200,
        height: 630,
        alt: "Vibora - Share your world. Find your people.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [absoluteUrl("/og")],
  },
  icons: {
    icon: [
      {
        url: "/assets/icons/favicon-48.png",
        type: "image/png",
        sizes: "48x48",
      },
      { url: "/assets/icons/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [
      {
        url: "/assets/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#0b0b0e",
  colorScheme: "dark",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/fonts/inter-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <ClerkProvider
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/feed"
          signUpFallbackRedirectUrl="/feed"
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
