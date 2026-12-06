import { randomBytes } from "node:crypto";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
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
  hooks: {
    /**
     * Runs before every auth request. For sign-up it rejects a duplicate email with a clear error.
     * Without this, Better Auth answers a duplicate with a fake "success" when autoSignIn is
     * false (to hide which emails exist), so the form would say "account created" and nothing
     * would be saved. The brief asks for a clear duplicate-email error instead.
     */
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const body = (ctx.body ?? {}) as { name?: unknown; email?: unknown };
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

      // Same rules as the register form, for anyone calling the API directly
      if (name.length < 2) {
        throw new APIError("BAD_REQUEST", { code: "INVALID_NAME", message: "Enter your name (at least 2 characters)." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new APIError("BAD_REQUEST", { code: "INVALID_EMAIL", message: "Enter a valid email address." });
      }

      // Emails are stored in lower case, so this also catches USER@test.com vs user@test.com
      const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (existing) {
        throw new APIError("UNPROCESSABLE_ENTITY", {
          code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
          message: "User already exists. Use another email.",
        });
      }
    }),
  },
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
