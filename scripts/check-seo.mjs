import assert from "node:assert/strict";
import sharp from "sharp";
const base = (process.env.SEO_BASE_URL || "http://localhost:3101").replace(
  /\/$/,
  ""
);
const canonical = (
  process.env.SITE_URL || "https://vibora-sigma.vercel.app"
).replace(/\/$/, "");
const headers = { "User-Agent": "Googlebot", Accept: "text/html" };
async function page(path, customHeaders = headers) {
  const response = await fetch(base + path, {
    headers: customHeaders,
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(
    response.status,
    200,
    `${path} must return 200 without a sign-in redirect`
  );
  return { response, text: await response.text() };
}
const { text: home } = await page("/");
assert.match(home, /Share your world/);
assert.match(home, /Find your people/);
assert.equal((home.match(/<h1[\s>]/g) || []).length, 1);
assert.equal(
  new URL(home.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || "").href,
  `${canonical}/`
);
assert.match(home, /name="description"/);
assert.match(home, /property="og:image"/);
assert.match(home, /name="twitter:card" content="summary_large_image"/);
assert.ok(!/name="robots" content="[^"]*noindex/.test(home));
assert.ok(!home.includes("fonts.googleapis.com"));
const json = [
  ...home.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
  ),
].map((match) => JSON.parse(match[1]));
assert.ok(
  json.some((value) =>
    value["@graph"]?.some((item) => item["@type"] === "WebSite")
  )
);
const { text: robots } = await page("/robots.txt");
assert.ok(robots.includes(`Sitemap: ${canonical}/sitemap.xml`));
assert.ok(!/Disallow: \/\s*(?:\n|$)/.test(robots));
const { text: sitemap } = await page("/sitemap.xml");
assert.ok(sitemap.includes(`<loc>${canonical}/</loc>`));
assert.ok(!/\/sign-in|\/sign-up|\/feed|\/saved|\/profile\//.test(sitemap));
const image = await fetch(base + "/og", {
  redirect: "manual",
  signal: AbortSignal.timeout(30000),
});
assert.equal(image.status, 200);
assert.match(image.headers.get("content-type") || "", /image\/png/);
const dimensions = await sharp(
  Buffer.from(await image.arrayBuffer())
).metadata();
assert.equal(dimensions.width, 1200);
assert.equal(dimensions.height, 630);
for (const path of ["/sign-in", "/feed", "/api/posts"]) {
  const result = await fetch(base + path, {
    redirect: "manual",
    headers: { Accept: "application/json", "Sec-Fetch-Dest": "empty" },
    signal: AbortSignal.timeout(30000),
  });
  assert.match(result.headers.get("x-robots-tag") || "", /noindex/);
  if (path === "/api/posts") assert.equal(result.status, 401);
}
const demo = await page("/p/a813e3b2635691efdaf655ea");
assert.match(demo.text, /name="robots" content="[^"]*noindex/);
assert.ok(!sitemap.includes("a813e3b2635691efdaf655ea"));
assert.ok(!demo.text.includes('"@type":"SocialMediaPosting"'));
const invalid = await fetch(base + "/p/not-a-post", {
  headers,
  redirect: "manual",
});
assert.equal(invalid.status, 404);
console.log(
  "SEO checks passed: crawlable homepage, canonical URLs, social previews, valid JSON-LD, robots, sitemap, private-page noindex, demo exclusion, 404 status, and API authentication."
);
