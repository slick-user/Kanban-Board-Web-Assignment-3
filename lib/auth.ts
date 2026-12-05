import { randomBytes } from "node:crypto";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mongodb" }),
  advanced: {
    database: {
      // MongoDB ids live in ObjectId columns, so Better Auth must generate
      // 24-character hex ids instead of its default base64url ids.
      generateId: () => randomBytes(12).toString("hex"),
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Register/login are separate steps in the demo.
    autoSignIn: false,
    // Better Auth defaults to scrypt; the brief requires bcrypt or argon2.
    password: {
      hash: hashPassword,
      verify: verifyPassword,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: ["USER", "ADMIN"],
        required: false,
        defaultValue: "USER",
        // Users must never be able to promote themselves through sign-up.
        input: false,
      },
    },
  },
  // Must be the last plugin so server actions can write auth cookies.
  plugins: [nextCookies()],
});
