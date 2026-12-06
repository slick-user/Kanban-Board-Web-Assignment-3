"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import Avatar from "./Avatar";

interface NavLink {
  href: string;
  label: string;
}

const baseLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/boards", label: "Boards" },
  { href: "/boards/new", label: "New board" },
  { href: "/team", label: "Team" },
  { href: "/about", label: "About" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const isAdmin = user?.role === "ADMIN";
  const isModerator = user?.role === "MODERATOR" || isAdmin;

  const links: NavLink[] = user
    ? [
        baseLinks[0],
        { href: "/dashboard", label: "Dashboard" },
        ...baseLinks.slice(1),
        ...(isModerator ? [{ href: "/moderator", label: "Moderator" }] : []),
        ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
      ]
    : baseLinks;

  const linkClass = (href: string) => {
    const active =
      href === "/"
        ? pathname === "/"
        : pathname === href ||
          (href === "/boards" &&
            pathname.startsWith("/boards") &&
            pathname !== "/boards/new");
    return `rounded-md px-3 py-2.5 text-sm font-medium lg:py-2 ${active ? "bg-brand/10 text-brand-dark" : "text-ink hover:bg-ink/5"}`;
  };

  const logout = async () => {
    setSigningOut(true);
    await authClient.signOut();
    setSigningOut(false);
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-h-10 items-center gap-2 text-lg font-bold">
          <Image src="/logo.svg" alt="" width={28} height={28} />
          TaskFlow
        </Link>
        <nav className="hidden gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-1 lg:flex">
          {isPending ? (
            <span className="px-3 text-sm text-muted" aria-hidden>
              …
            </span>
          ) : user ? (
            <div className="flex items-center gap-2">
              <span
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted"
                title={`Signed in as ${user.email} (${user.role})`}
              >
                <Avatar name={user.name} />
                <span className="max-w-[9rem] truncate">{user.name}</span>
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                disabled={signingOut}
                className="min-h-10 rounded-md border border-line px-3 text-sm font-medium hover:border-brand hover:text-brand disabled:opacity-50"
              >
                {signingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="min-h-10 inline-flex items-center rounded-md border border-line px-3 text-sm font-medium hover:border-brand hover:text-brand"
            >
              Log in
            </Link>
          )}
        </div>
        <button
          type="button"
          className="min-h-10 rounded-md border border-line px-4 text-sm font-medium lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          className="flex flex-col gap-1 border-t border-line px-4 py-3 sm:px-6 lg:hidden"
          aria-label="Mobile"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={linkClass(l.href)}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          {isPending ? null : user ? (
            <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-2">
              <span className="flex items-center gap-2 px-3 py-2 text-sm text-muted">
                <Avatar name={user.name} />
                <span className="max-w-[10rem] truncate">{user.name}</span>
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                disabled={signingOut}
                className="min-h-10 rounded-md border border-line px-3 text-sm font-medium disabled:opacity-50"
              >
                {signingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="mt-1 inline-flex min-h-10 items-center rounded-md border border-line px-3 text-sm font-medium"
              onClick={() => setOpen(false)}
            >
              Log in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
