import type { Metadata } from "next";
import Link from "next/link";

import LoginForm from "@/components/LoginForm";
import { safeCallbackUrl } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in with your TaskFlow email and password.",
};

interface LoginPageProps {
  searchParams: Promise<{ callbackUrl?: string; registered?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Log in</h1>
        <p className="mt-1 text-sm text-muted">
          Use the email and password you registered with. Need an account?{" "}
          <Link
            href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            className="font-medium text-brand hover:underline"
          >
            Create one
          </Link>
          .
        </p>
      </div>
      <LoginForm callbackUrl={callbackUrl} registered={params.registered === "1"} />
    </div>
  );
}
