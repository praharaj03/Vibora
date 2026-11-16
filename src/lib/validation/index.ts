import * as z from "zod";

// ============================================================
// USER
// ============================================================
export const ProfileValidation = z.object({
  file: z.custom<File[]>(),
  name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters." })
    .max(128),
  username: z
    .string()
    .min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email(),
  bio: z.string().max(500),
});

// ============================================================
// POST
// ============================================================
export const PostValidation = z.object({
  caption: z
    .string()
    .trim()
    .min(1, { message: "Write something to share." })
    .max(2200, { message: "Maximum 2,200 characters." }),
  file: z.custom<File[]>(),
  location: z.string().max(120, { message: "Maximum 120 characters." }),
  tags: z.string(),
});
