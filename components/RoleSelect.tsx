"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminSetRoleAction } from "@/app/actions/admin";

interface RoleSelectProps {
  userId: string;
  userName: string;
  role: "USER" | "ADMIN";
  /** The admin viewing the page cannot change their own role */
  disabled?: boolean;
}

/** Client Component: reacts to the select changing and shows the server's answer. */
export default function RoleSelect({ userId, userName, role, disabled = false }: RoleSelectProps) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const change = async (next: "USER" | "ADMIN") => {
    const previous = value;
    setValue(next);
    setBusy(true);
    setError("");
    const result = await adminSetRoleAction(userId, next);
    setBusy(false);
    if (!result.ok) {
      setValue(previous);
      setError(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <div>
      <label htmlFor={`role-${userId}`} className="sr-only">Role for {userName}</label>
      <select
        id={`role-${userId}`}
        value={value}
        disabled={disabled || busy}
        onChange={(e) => change(e.target.value as "USER" | "ADMIN")}
        title={disabled ? "You cannot change your own role" : undefined}
        className="min-h-9 rounded-lg border border-line bg-white px-2 text-sm disabled:opacity-60"
      >
        <option value="USER">USER</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
