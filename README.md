# Vibora

Vibora is a photo-sharing social application owned and maintained by [praharaj03](https://github.com/praharaj03). Share moments, discover creators, and keep your favorite posts in one place.

## Features

- Clerk sign-in, sign-up, Google authentication, and account management.
- Home feed, creator directory, search, and cursor-based discovery.
- Photo uploads with captions, tags, and locations.
- Post editing and deletion with ownership checks on the server.
- Atomic likes and personal saved posts.
- Profiles, profile editing, and a private liked-posts view.
- Responsive navigation and Vibora branding throughout.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- Clerk for authentication
- MongoDB Atlas for profiles, posts, likes, and saves
- MongoDB GridFS for persistent image uploads
- TanStack React Query for client data and caching
- Tailwind CSS, Radix UI, React Hook Form, and Zod

## Local setup

Use Node.js 22 or newer and npm.

```bash
git clone git@github.com:praharaj03/Vibora.git
cd Vibora
npm install
cp .env.example .env.local
```

Set your application keys and database connection in `.env.local`:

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

Use keys from the same Clerk application and enable verified email addresses. Sign-in and sign-up live at `/sign-in` and `/sign-up`, including verification and callback routes. Google sign-in is available when enabled in Clerk.

Set `MONGODB_URI` to your MongoDB connection string. `MONGODB_DB_NAME` defaults to `vibora`, so the application uses a dedicated database even when the cluster hosts other projects. Give the database user read/write access to this database and allow your application server through Atlas network access. Collections and indexes are created automatically when the first profile is provisioned.

Only the Clerk publishable key uses `NEXT_PUBLIC_`. Keep the Clerk secret and MongoDB URI on the server and out of Git. Restart the development server after changing environment variables.

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Data and permissions

All `/api` data routes verify the Clerk session before accessing MongoDB. The authenticated Clerk identity provisions a single app profile; request payloads cannot choose the acting user. Posts and profile edits enforce ownership. Likes update only the current member's state, and email addresses, saves, and liked-post lists are returned only to the profile owner.

Images are validated as PNG, JPEG, or WEBP and stored in GridFS with an owner. Uploads are limited to 4 MB. Attached post/profile images can be viewed by signed-in members; unattached uploads remain private. Replaced and deleted images are removed when no content references them.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run typecheck` | Check TypeScript |
| `npm run test:auth` | Test validation, ownership, and injection protections |
| `npm run test:db` | Test the live MongoDB data flow in a temporary database |
| `npm run lint` | Run ESLint |

`test:db` loads `.env.local`, creates a randomly named `vibora_test_...` database, exercises profiles, uploads, posts, likes, saves, pagination, and permissions, then deletes that test database. The configured database user needs permission to create and remove the test database.

## Project structure

```text
src/
  app/                 Routes, layouts, metadata, and providers
    api/[...path]/     Clerk-protected data and file API
  _auth/               Clerk sign-in/sign-up views and layout
  _root/               Feed, discovery, posts, and profiles
  components/          Navigation, uploaders, forms, and UI
  context/             Clerk session and app profile state
  lib/api.ts           Browser API client
  lib/server/          MongoDB connection, data store, and validation
  lib/react-query/     Queries, mutations, and cache provider
  types/               Shared response and form types
public/assets/         Vibora logos, collage, icons, and images
tests/                 Security and MongoDB integration tests
```

## Deployment

```bash
npm run build
npm start
```

The repository includes Next.js configuration for Vercel. Set the Clerk and MongoDB environment variables in the hosting environment, use Clerk production keys and the deployed hostname, and configure Atlas network access for the server. Image uploads run through the Next.js API and fit within Vercel's request body limit.

## Project owner

Vibora is a personal project by [praharaj03](https://github.com/praharaj03).

[Repository](https://github.com/praharaj03/Vibora) | [Issues](https://github.com/praharaj03/Vibora/issues)
