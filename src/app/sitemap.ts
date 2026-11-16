import type { MetadataRoute } from "next";
import { getDatabase } from "@/lib/server/mongodb";
import type { PostRow } from "@/lib/server/social";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDatabase();
  // Public share URLs only. Demo members and app/session pages are not search content.
  const posts = await db
    .collection<PostRow>("posts")
    .aggregate<Pick<PostRow, "_id" | "updatedAt">>([
      { $match: { schemaVersion: 2, isDemo: { $ne: true } } },
      {
        $lookup: {
          from: "users",
          localField: "creatorId",
          foreignField: "_id",
          as: "creator",
        },
      },
      {
        $match: {
          "creator.0": { $exists: true },
          "creator.isDemo": { $ne: true },
        },
      },
      { $sort: { updatedAt: -1, _id: -1 } },
      { $limit: 10000 },
      { $project: { _id: 1, updatedAt: 1 } },
    ])
    .toArray();
  return [
    { url: absoluteUrl() },
    ...posts.map((post) => ({
      url: absoluteUrl(`/p/${post._id.toHexString()}`),
      lastModified: post.updatedAt,
    })),
  ];
}
