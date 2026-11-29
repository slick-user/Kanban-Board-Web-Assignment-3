"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { CreateUserInput, User } from "@/types";
import { users as seedUsers } from "@/data";
import { todayISO } from "@/lib/format";

interface UserContextValue {
  /** Hardcoded seed users plus any added at runtime (React state only, not persisted) */
  users: User[];
  /** Fake login: who is "signed in" (null when signed out) */
  currentUser: User | null;
  /** Sign in as an existing user by name; returns false if no such user */
  login: (name: string) => boolean;
  logout: () => void;
  /** Create a new user (name + optional role), then sign in as them; reuses an existing user on name clash */
  createUser: (input: CreateUserInput) => User;
  findUser: (name: string) => User | undefined;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(seedUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const findUser = (name: string) => users.find((u) => u.name.toLowerCase() === name.trim().toLowerCase());

  const login = (name: string) => {
    const u = findUser(name);
    if (!u) return false;
    setCurrentUser(u);
    return true;
  };

  const logout = () => setCurrentUser(null);

  const createUser = ({ name, role }: CreateUserInput) => {
    const trimmed = name.trim();
    const existing = findUser(trimmed);
    if (existing) {
      setCurrentUser(existing);
      return existing;
    }
    const user: User = { id: `u-${Date.now()}`, name: trimmed, role: role?.trim() || undefined, createdAt: todayISO() };
    setUsers((prev) => [...prev, user]);
    setCurrentUser(user);
    return user;
  };

  return <UserContext.Provider value={{ users, currentUser, login, logout, createUser, findUser }}>{children}</UserContext.Provider>;
}

export function useUsers(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUsers must be used inside <UserProvider>");
  return ctx;
}
