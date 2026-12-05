"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { isValidEmail } from "@/lib/validation";
import Button from "./Button";

interface LoginFormProps {
  callbackUrl: string;
  registered?: boolean;
}

const field =
  "min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-base sm:text-sm";

function loginError(error: { code?: string; message?: string } | null): string {
  if (!error) return "Could not log in. Try again.";
  if (
    error.code === "INVALID_EMAIL_OR_PASSWORD" ||
    error.message?.toLowerCase().includes("invalid email or password")
  ) {
    return "Wrong email or password.";
  }
  if (error.code === "EMAIL_NOT_VERIFIED") {
    return "Verify your email before logging in.";
  }
  return error.message || "Could not log in. Try again.";
}

export default function LoginForm({ callbackUrl, registered = false }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email.";
    else if (!isValidEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setPending(true);
    const { error } = await authClient.signIn.email({
      email: email.trim().toLowerCase(),
      password,
      rememberMe: true,
    });
    setPending(false);

    if (error) {
      setFormError(loginError(error));
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  };

  return (
    <div className="space-y-5 rounded-xl border border-line bg-white p-4 sm:p-6">
      {registered && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Account created. Log in with your email and password.
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={field}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
          />
          {errors.email && (
            <p id="email-error" className="mt-1 text-xs text-rose-700">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className={field}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          {errors.password && (
            <p id="password-error" className="mt-1 text-xs text-rose-700">
              {errors.password}
            </p>
          )}
        </div>

        {formError && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {formError}
          </p>
        )}

        <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <p className="text-sm text-muted">
        New here?{" "}
        <Link
          href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-brand hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
