import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Fake login or create a new user. No backend — state only, nothing is saved.",
};

export default function LoginPage() {
  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-bold sm:text-3xl">Log in or create a user</h1>
      <p className="text-sm text-muted">
        This is a frontend-only demo. Logging in or creating a user just updates React state and shows a confirmation — nothing is persisted.
      </p>
      <LoginForm />
    </div>
  );
}
