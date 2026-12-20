import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RailGo", template: "%s | RailGo" },
  description: "Live train traffic and ticket booking.",
};

const nav = [
  { href: "/", label: "Book" },
  { href: "/traffic", label: "Live traffic" },
  { href: "/my-tickets", label: "My ticket" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="bg-brand text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="text-xl font-extrabold tracking-tight">RailGo</Link>
            <nav className="flex gap-1" aria-label="Main">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="rounded px-3 py-1.5 font-semibold hover:bg-white/15">{n.label}</Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-600">
          RailGo demo network. Schedules and fares are simulated. <Link href="/admin" className="underline">Operations</Link>
        </footer>
      </body>
    </html>
  );
}
