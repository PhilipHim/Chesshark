"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBoard, IconBook, IconGames, IconPerson, IconPuzzle } from "./icons";

const TABS = [
  { href: "/", label: "Games", Icon: IconGames, match: (p: string) => p === "/" || p.startsWith("/game") },
  { href: "/puzzles", label: "Puzzles", Icon: IconPuzzle, match: (p: string) => p.startsWith("/puzzles") },
  { href: "/learn", label: "Learn", Icon: IconBook, match: (p: string) => p.startsWith("/learn") },
  { href: "/play", label: "Play", Icon: IconBoard, match: (p: string) => p.startsWith("/play") },
  { href: "/profile", label: "Profile", Icon: IconPerson, match: (p: string) => p.startsWith("/profile") },
];

function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="Chesshark">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-coral">
        <Image src="/shark.png" alt="" width={26} height={22} priority />
      </span>
      {!compact && <span className="text-[19px] font-bold tracking-tight">Chesshark</span>}
    </Link>
  );
}

export function AppNav() {
  const path = usePathname();
  return (
    <>
      {/* Phone: tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="flex">
          {TABS.map(({ href, label, Icon, match }) => {
            const active = match(path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center gap-1 pt-2 pb-1.5 text-[10.5px] font-semibold ${
                  active ? "text-coral" : "text-muted"
                }`}
              >
                <Icon size={24} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Tablet: icon rail. Desktop: sidebar with labels */}
      <nav className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col border-r border-line bg-canvas py-5 md:flex lg:w-60 lg:px-3">
        <div className="mb-8 flex justify-center lg:justify-start">
          <span className="lg:hidden">
            <Logo compact />
          </span>
          <span className="hidden lg:block">
            <Logo />
          </span>
        </div>
        <div className="flex flex-col gap-1 px-2 lg:px-0">
          {TABS.map(({ href, label, Icon, match }) => {
            const active = match(path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-semibold transition-colors lg:flex-row lg:gap-3 lg:px-3 lg:text-[15px] ${
                  active ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink"
                }`}
              >
                <Icon size={22} className={active ? "text-coral" : ""} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
