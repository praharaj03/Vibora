# Vibora

Vibora is a social platform by [praharaj03](https://github.com/praharaj03). Share a moment, find your people, and make your feed your own.

## What works

- Clerk sign-in, sign-up, account management, and Google authentication when enabled in Clerk.
- Responsive home feed with **For you** and **Following** tabs and cursor pagination.
- People directory, search, follows, exact follower/following counts, and connection lists.
- Photo, video, and text posts with captions, tags, locations, editing, and deletion.
- Likes, comments with author/post-owner deletion, bookmarks, and sharing.
- Public share links at `/p/:id` with social preview metadata. Shares count distinct sharing members.
- Profiles with actual post counts; liked posts, saved posts, and email are private to their owner.
- 50 fictional demo profiles, 100 sample posts, and seeded social interactions. Demo badges distinguish sample members from real accounts.
- Public, server-rendered homepage at `/`; signed-in feed at `/feed`.
- Canonical metadata, social preview cards, public-post structured data, robots rules, and a real-post sitemap.
- Existing Vibora sign-in layout preserved.

## Stack

Next.js 16 App Router / React 19 / TypeScript / Clerk / MongoDB Atlas / Vercel Blob / TanStack Query / Tailwind CSS / Radix UI / Zod.

Appwrite is not used. Media bytes are not stored in MongoDB.

## Local setup

Use **Node.js 22** and npm.

```bash
git clone git@github.com:praharaj03/Vibora.git
cd Vibora
npm ci
cp .env.example .env.local
```

On PowerShell, use `Copy-Item .env.example .env.local`. Configure the matching Clerk publishable/secret keys and a MongoDB connection in `.env.local`. The database name defaults to `vibora`; use a dedicated database and a MongoDB user with appropriate access.

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/
MONGODB_URI=
MONGODB_DB_NAME=vibora
```

Clerk members need a verified primary email. Enable your desired sign-in methods in Clerk. No demo password or shared login exists: the 50 seeded members are app profiles, not Clerk identities.

### Connect media storage

Connect a **public** Vercel Blob store to the project using OIDC credentials:

```bash
npx vercel login
npx vercel link
# For a new project only: create a store, then connect it.
npx vercel storage create vibora-media --type blob --access public
npx vercel storage connect vibora-media --auth oidc --yes
npx vercel env pull .env.development.local
```

The current Vibora project already has a connected store; do not create a duplicate. For an existing token-based connection, use `npx vercel storage update vibora-media --auth oidc --yes`.

The connection provisions `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY`. The env pull supplies a short-lived `VERCEL_OIDC_TOKEN` locally; refresh it when it expires. Vercel supplies and refreshes deployment credentials automatically. Local development loads `.env.development.local`; local production testing also needs these settings in `.env.local`.

Only the Clerk publishable key uses `NEXT_PUBLIC_`. Keep database credentials, Clerk secrets, and tokens out of Git.

```bash
npm run check:env
npm run db:seed
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Compact data model

| Collection                 | Stored data                                                                                    |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| `users`                    | Clerk identity reference, public profile, avatar URL                                           |
| `posts`                    | Creator ObjectId, caption, tags, location, optional media ObjectId, timestamps, schema version |
| `media`                    | Owner, CDN URL/path, content type, size, upload status                                         |
| `likes`, `saves`, `shares` | Unique member/post relationships                                                               |
| `follows`                  | Unique follower/following relationships                                                        |
| `comments`                 | Post/author ObjectIds, bounded text, timestamp                                                 |
| `rate_limits`              | Short-lived mutation buckets with a TTL index                                                  |

Post records contain no image/video data, duplicated profile objects, or growing arrays of likes/comments. The seeded posts average about **310 BSON bytes**. Counts are computed from indexed relationships and remain accurate after repeated likes/follows or deletions.

Photos are resized in the browser to a maximum 1,600-pixel edge and encoded as WebP. Supported source photos: JPEG, PNG, WebP up to 10 MB; videos: MP4/WebM up to 50 MB. Videos are stored as uploaded; no video transcoding service is included.

Files upload directly to Blob using narrowly scoped, expiring upload authorization, including multipart upload for large files. The server verifies file metadata with Blob before attaching it to a post. Replaced/deleted files are removed when no post or avatar references them. Public media and shared post links can be viewed without signing in; this app does not implement private posts.

Demo media uses 88 distinct Picsum/Unsplash photos, 50 distinct Pravatar portraits, and four different sample clips from MDN, W3C/Blender, and Video.js, so seeding adds no media binaries to MongoDB or Blob. These third-party sample assets can be replaced with your own before launch.

## Seed data

`npm run db:seed` adds exactly 50 fictional members and 100 sample posts, with follows, likes, comments, and shares. Deterministic identifiers and insert-only upserts make reruns safe. Real members and their content are preserved; existing demo edits are not reset. Each demo profile has an individual bio, and all 100 captions and 92 media URLs are distinct. Photo credits are recorded in `scripts/demo-photos.json`. The video examples are MDN's CC0 flower clip, Blender's Sintel and Big Buck Bunny trailers hosted by W3C, and the Video.js oceans demo.

To explicitly replace the seeded profiles and post content with the current unique catalog, run `npm run db:seed -- --refresh-demo`. This updates only the deterministic demo records marked `isDemo: true`, preserving their IDs, ownership, creation times, likes, comments, shares, follows, and saves. Real member records are never selected.

The script refuses to seed over legacy posts with a different schema version. Such data must be migrated explicitly before using this schema. The current Vibora database had no legacy posts or GridFS files when this schema was introduced.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run test:db
npm run test:storage
npm run build
npm start
```

- `test:db` creates a random `vibora_test_...` database, exercises profile provisioning, media ownership, compact posts, follows, likes, comments, shares, saves, privacy, pagination, and deletion, then removes only that temporary database.
- `test:storage` verifies actual direct and multipart uploads, downloads and compares the bytes, then deletes only its generated verification files. It uses the connected Blob store and a temporary local upload handler; it does not bypass app authentication.
- GitHub Actions runs type checking, lint, security tests, and the production build without private credentials.
- `GET /api/health` returns 200 when the database is reachable and required application configuration is present. It does not expose credentials.

## Search and social previews

The public homepage renders without a login or JavaScript. Signed-in visitors continue to `/feed`; account and app pages carry `noindex` metadata and headers. Shared posts have unique titles, descriptions, canonical URLs, Open Graph/Twitter images, and safely serialized `SocialMediaPosting` JSON-LD for real members. Demo posts remain shareable but are marked `noindex` and excluded from the sitemap.

- `/robots.txt` points crawlers to `/sitemap.xml` and leaves app pages crawlable so their `noindex` rules can be read. API and Clerk service routes are excluded from crawling.
- `/sitemap.xml` lists the homepage and up to 10,000 current public posts from real members, with actual modification timestamps. It queries MongoDB at request time, so deletions are reflected automatically. Larger datasets should use paginated sitemap indexes.
- `/og` is a static 1,200 x 630 PNG for brand previews. Photo posts use their own image.
- The existing Inter font is served locally in WOFF2 format with `font-display: swap`; its license is in `public/fonts/OFL.txt`.
- Canonical URLs default to `https://vibora-sigma.vercel.app`. Set server-only `SITE_URL` when connecting a custom primary domain. Optional `GOOGLE_SITE_VERIFICATION` adds a Google Search Console verification meta tag.

After deployment, verify ownership in Google Search Console and submit `https://vibora-sigma.vercel.app/sitemap.xml`. Indexing and ranking depend on search engines; this configuration does not guarantee placement.

`npm run test:seo` checks canonical construction and JSON-LD injection safety. With the production server running on port 3101, `npm run check:seo` checks crawler responses, metadata, robots, sitemap exclusions, share cards, private-page indexing, and authentication. Set `SEO_BASE_URL` to check a deployment instead. The demo-page check expects the standard seed data.

## Deployment

The Vercel project is `praharaj25/vibora`, with Node.js 22 and a Mumbai media store/function region. Configure the Clerk/MongoDB environment variables above and keep the Blob connection enabled for the intended environments. Atlas must allow the application server's network access.

```bash
npm run build
npx vercel          # create a reviewable preview
npx vercel --prod   # publish after verification
```

The current supplied Clerk keys belong to a **test instance**. For a public production launch, replace both with matching live Clerk keys and configure the deployed hostname/sign-in methods in Clerk. Review external sample media and remove demo content if you want a clean launch.

A local build or linked Vercel project does not itself publish a deployment. Git deployment automation is separate from the repository's validation workflow.

## Project structure

```text
src/app/                 Next.js routes, layouts, public share pages
src/app/api/             Clerk-protected social API, uploads, health
src/_auth/               Preserved sign-in/sign-up layout
src/_root/               Feed, discovery, posts, profiles
src/components/          Social components, navigation, forms
src/lib/server/          MongoDB store, permissions, validation
src/lib/react-query/     Data queries, mutations, cache invalidation
src/lib/api.ts           Browser API and direct media uploads
src/social.css           Responsive app styling, scoped away from auth
scripts/                 Demo seed, configuration and storage checks
tests/                   Security and MongoDB integration tests
```

## Owner

Vibora is owned and maintained by [praharaj03](https://github.com/praharaj03).

[Repository](https://github.com/praharaj03/Vibora) / [Issues](https://github.com/praharaj03/Vibora/issues)
