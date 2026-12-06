import { randomBytes } from "node:crypto";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const socialProviders = {
  ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? {
        github: {
          clientId: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
        },
      }
    : {}),
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
};

function trustedOrigins(): string[] {
  const origins = new Set<string>();
  const base = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (base) origins.add(base);
  const extra = process.env.BETTER_AUTH_TRUSTED_ORIGINS;
  if (extra) {
    for (const value of extra.split(",")) {
      const trimmed = value.trim();
      if (trimmed) origins.add(trimmed);
    }
  }
  if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`);
  return [...origins];
}

export const auth = betterAuth({
  appName: "TaskFlow",
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: trustedOrigins(),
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
  socialProviders,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["github", "google"],
    },
  },
  user: {
    additionalFields: {
      role: {
        type: ["USER", "ADMIN", "MODERATOR"],
        required: false,
        defaultValue: "USER",
        // Users must never be able to promote themselves through sign-up or OAuth.
        input: false,
      },
    },
  },
  // Must be the last plugin so server actions can write auth cookies.
  plugins: [nextCookies()],
});
