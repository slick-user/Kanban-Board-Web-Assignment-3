"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useUsers } from "./UserProvider";
import Button from "./Button";

type Mode = "login" | "signup";

interface LoginFormProps {
  /** Starting mode; user can switch */
  defaultMode?: Mode;
  /** Where to link after success */
  successHref?: string;
}

const field = "min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-base sm:text-sm";

export default function LoginForm({ defaultMode = "login", successHref = "/" }: LoginFormProps) {
  const { users, currentUser, login, createUser, logout, findUser } = useUsers();
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [message, setMessage] = useState<string | null>(null);

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setMessage(null);
  };

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    const trimmed = name.trim();

    if (mode === "login") {
      if (trimmed.length < 1) return setErrors({ name: "Enter your name to log in." });
      const u = findUser(trimmed);
      if (!u) return setErrors({ name: `No user named “${trimmed}”. Switch to “Create user” to add yourself.` });
      const ok = login(trimmed);
      setErrors({});
      setMessage(ok ? `Logged in as ${u.name}. This is a fake login — nothing is saved.` : "Could not log in.");
      return;
    }

    // sign up / create user
    if (trimmed.length < 2) return setErrors({ name: "Enter a name with at least 2 characters." });
    if (findUser(trimmed)) return setErrors({ name: `A user named “${trimmed}” already exists. Use “Log in” instead.` });
    const created = createUser({ name: trimmed, role });
    setErrors({});
    setMessage(`Created and logged in as ${created.name}. This is a fake action — nothing is saved.`);
    setName("");
    setRole("");
  };

  return (
    <div className="space-y-5 rounded-xl border border-line bg-white p-4 sm:p-6">
      {currentUser ? (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
          <p className="font-semibold">You are logged in as {currentUser.name}</p>
          {currentUser.role && <p className="mt-0.5 text-muted">{currentUser.role}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button href={successHref}>Continue</Button>
            <Button variant="secondary" onClick={() => { logout(); setMessage(null); }}>Log out</Button>
          </div>
        </div>
      ) : (
        <>
          <div className="inline-flex rounded-lg bg-ink/5 p-0.5" role="tablist" aria-label="Login mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              className={`min-h-10 rounded-md px-4 text-sm font-medium ${mode === "login" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={`min-h-10 rounded-md px-4 text-sm font-medium ${mode === "signup" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}
            >
              Create user
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium">Name</label>
              <input
                id="name"
                className={field}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name}
                placeholder={mode === "login" ? "Existing user name" : "Your name"}
                autoComplete="name"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-700">{errors.name}</p>}
            </div>

            {mode === "signup" && (
              <div>
                <label htmlFor="role" className="mb-1 block text-sm font-medium">Role <span className="text-muted">(optional)</span></label>
                <input
                  id="role"
                  className={field}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Developer, Designer, QA"
                />
              </div>
            )}

            <Button type="submit" className="w-full sm:w-auto">
              {mode === "login" ? "Log in" : "Create user"}
            </Button>
          </form>
        </>
      )}

      {message && (
        <p role="status" className="rounded-lg border border-line bg-paper px-3 py-2 text-sm">
          {message}{" "}
          {!currentUser && <Link href={successHref} className="font-medium text-brand hover:underline">Continue</Link>}
        </p>
      )}

      {mode === "login" && !currentUser && (
        <p className="text-sm text-muted">
          There are {users.length} users. See them on the <Link href="/team" className="font-medium text-brand hover:underline">Team page</Link>, or{" "}
          <button type="button" onClick={() => switchMode("signup")} className="font-medium text-brand hover:underline">create a new user</button>.
        </p>
      )}
    </div>
  );
}
