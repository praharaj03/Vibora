export const SITE_NAME = "Vibora";
export const SITE_URL = new URL(
  process.env.SITE_URL || "https://vibora-sigma.vercel.app"
).origin;
export const SITE_TITLE = "Vibora | Share Photos, Videos & Find Your People";
export const SITE_DESCRIPTION =
  "Share photos, videos, and everyday moments on Vibora. Discover creators, follow your people, and join conversations around the things you love.";

export const absoluteUrl = (pathname = "/") => new URL(pathname, SITE_URL).href;

// User captions must never be able to close a JSON-LD script element.
export const serializeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");
