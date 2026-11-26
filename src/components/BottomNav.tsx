"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Partien", icon: "♟", match: (p: string) => p === "/" || p.startsWith("/partie") },
  { href: "/puzzles", label: "Puzzles", icon: "🧩", match: (p: string) => p.startsWith("/puzzles") },
  { href: "/lernen", label: "Lernen", icon: "📖", match: (p: string) => p.startsWith("/lernen") },
  { href: "/brett", label: "Brett", icon: "♜", match: (p: string) => p.startsWith("/brett") },
  { href: "/einstellungen", label: "Profil", icon: "👤", match: (p: string) => p.startsWith("/einstellungen") },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-xl">
        {TABS.map((t) => {
          const active = t.match(path);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
                active ? "text-accent" : "text-muted"
              }`}
            >
              <span className={`text-xl leading-none ${active ? "" : "grayscale opacity-80"}`}>{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
