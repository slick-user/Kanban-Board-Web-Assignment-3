import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Footer, { type FooterLink } from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { UserProvider } from "@/components/UserProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TaskFlow | Kanban task boards", template: "%s | TaskFlow" },
  description: "TaskFlow is a Kanban task board app: create boards, add tasks and move them across columns.",
};

const footerLinks: FooterLink[] = [
  { href: "/boards", label: "Boards" },
  { href: "/boards/new", label: "New board" },
  { href: "/team", label: "Team" },
  { href: "/login", label: "Log in" },
  { href: "/about", label: "About" },
];

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex overflow-x-hidden min-h-screen flex-col font-sans antialiased">
        <UserProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">{children}</main>
          <Footer tagline="TaskFlow. CS4032 Web Programming, Assignment 3, Fall 2026." links={footerLinks} />
        </UserProvider>
      </body>
    </html>
  );
}
