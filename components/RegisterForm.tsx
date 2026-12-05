"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { isValidEmail } from "@/lib/validation";
import Button from "./Button";

interface RegisterFormProps {
  callbackUrl: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

const field =
  "min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-base sm:text-sm";

function registerError(error: { code?: string; message?: string } | null): string {
  if (!error) return "Could not create the account. Try again.";
  if (
    error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
    error.message?.toLowerCase().includes("already exists")
  ) {
    return "That email is already registered. Log in instead.";
  }
  if (error.code === "PASSWORD_TOO_SHORT") {
    return "Password must be at least 8 characters.";
  }
  return error.message || "Could not create the account. Try again.";
}

export default function RegisterForm({ callbackUrl }: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name (at least 2 characters).";
    if (!email.trim()) nextErrors.email = "Enter your email.";
    else if (!isValidEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (confirm !== password) nextErrors.confirm = "Passwords do not match.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setPending(true);
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    setPending(false);

    if (error) {
      setFormError(registerError(error));
      return;
    }

    router.push(`/login?registered=1&callbackUrl=${encodeURIComponent(callbackUrl)}`);
  };

  return (
    <div className="space-y-5 rounded-xl border border-line bg-white p-4 sm:p-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            placeholder="Your name"
          />
          {errors.name && (
            <p id="name-error" className="mt-1 text-xs text-rose-700">
              {errors.name}
            </p>
          )}
        </div>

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
            autoComplete="new-password"
            className={field}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          {errors.password ? (
            <p id="password-error" className="mt-1 text-xs text-rose-700">
              {errors.password}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
          )}
        </div>

        <div>
          <label htmlFor="confirm" className="mb-1 block text-sm font-medium">
            Confirm password
          </label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            className={field}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={!!errors.confirm}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
          />
          {errors.confirm && (
            <p id="confirm-error" className="mt-1 text-xs text-rose-700">
              {errors.confirm}
            </p>
          )}
        </div>

        {formError && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {formError}
          </p>
        )}

        <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-medium text-brand hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
