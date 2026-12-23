"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreProvider, useStore } from "@/lib/store";
import { airports, findAirport } from "@/lib/airports";

const links = [
  { href: "/", label: "Eat" },
  { href: "/flight", label: "My Flight" },
  { href: "/favorites", label: "Favorites" },
  { href: "/stay", label: "Stay" },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { airportCode, setAirportCode } = useStore();
  const airport = findAirport(airportCode);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/" className="text-lg font-semibold tracking-tight">
              layover buddy
            </Link>
            <p className="text-sm text-muted">
              {airport ? `${airport.code} · ${airport.city}` : "Pick an airport"}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">Airport</span>
            <select
              className="rounded-full border border-line bg-surface px-3 py-2"
              value={airportCode}
              onChange={(event) => setAirportCode(event.target.value)}
            >
              {airports.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} · {item.city}
                </option>
              ))}
            </select>
          </label>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 px-4 pb-3">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/" || pathname.startsWith("/eat/")
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  active ? "bg-accent text-black" : "text-muted hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto min-w-0 max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <Shell>{children}</Shell>
    </StoreProvider>
  );
}
