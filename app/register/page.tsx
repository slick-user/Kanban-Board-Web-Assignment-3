import type { Metadata } from "next";
import Link from "next/link";

import RegisterForm from "@/components/RegisterForm";
import { safeCallbackUrl } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a TaskFlow account with your email and a password.",
};

interface RegisterPageProps {
  searchParams: Promise<{ callbackUrl?: string }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Create account</h1>
        <p className="mt-1 text-sm text-muted">
          New accounts start with the normal user role. An admin can promote you later.
          Already registered?{" "}
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            className="font-medium text-brand hover:underline"
          >
            Log in
          </Link>
          .
        </p>
      </div>
      <RegisterForm callbackUrl={callbackUrl} />
    </div>
  );
}
