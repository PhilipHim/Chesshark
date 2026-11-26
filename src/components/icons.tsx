import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 22, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconGames = (p: P) => (
  <Base {...p}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M4 12h16M12 4v16" />
    <path d="M8 8h.01M16 16h.01" strokeWidth={2.6} />
  </Base>
);

export const IconPuzzle = (p: P) => (
  <Base {...p}>
    <path d="M10 4.5a2 2 0 1 1 4 0V6h3a1 1 0 0 1 1 1v3h-1.5a2 2 0 1 0 0 4H18v3a1 1 0 0 1-1 1h-3v-1.5a2 2 0 1 0-4 0V18H7a1 1 0 0 1-1-1v-3h1.5a2 2 0 1 0 0-4H6V7a1 1 0 0 1 1-1h3z" />
  </Base>
);

export const IconBook = (p: P) => (
  <Base {...p}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
    <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" />
  </Base>
);

export const IconBoard = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="7" r="2.75" />
    <path d="M9.5 11.5h5M10.3 11.5 9 17h6l-1.3-5.5M7 20.5h10l-1-3.5H8z" />
  </Base>
);

export const IconPerson = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 19.5c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5" />
  </Base>
);

export const IconChevronLeft = (p: P) => (
  <Base {...p}>
    <path d="M14.5 6 8.5 12l6 6" />
  </Base>
);

export const IconChevronRight = (p: P) => (
  <Base {...p}>
    <path d="m9.5 6 6 6-6 6" />
  </Base>
);

export const IconFirst = (p: P) => (
  <Base {...p}>
    <path d="M6 6v12M17 6l-6 6 6 6" />
  </Base>
);

export const IconLast = (p: P) => (
  <Base {...p}>
    <path d="M18 6v12M7 6l6 6-6 6" />
  </Base>
);

export const IconRefresh = (p: P) => (
  <Base {...p}>
    <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5" />
  </Base>
);

export const IconPlus = (p: P) => (
  <Base {...p}>
    <path d="M12 5v14M5 12h14" />
  </Base>
);

export const IconFlip = (p: P) => (
  <Base {...p}>
    <path d="M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3" />
  </Base>
);

export const IconUndo = (p: P) => (
  <Base {...p}>
    <path d="M9 14 4.5 9.5 9 5" />
    <path d="M5 9.5h9.5a5 5 0 0 1 0 10H11" />
  </Base>
);

export const IconFlag = (p: P) => (
  <Base {...p}>
    <path d="M6 21V4M6 4h10l-2 4 2 4H6" />
  </Base>
);

export const IconBulb = (p: P) => (
  <Base {...p}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z" />
  </Base>
);

export const IconEye = (p: P) => (
  <Base {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.75" />
  </Base>
);

export const IconCheck = (p: P) => (
  <Base {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Base>
);

export const IconLock = (p: P) => (
  <Base {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </Base>
);

export const IconStar = ({ filled, ...p }: P & { filled?: boolean }) => (
  <Base {...p} fill={filled ? "currentColor" : "none"}>
    <path d="m12 4 2.4 5 5.3.6-4 3.6 1.2 5.3L12 15.8l-4.9 2.7 1.2-5.3-4-3.6 5.3-.6z" />
  </Base>
);

export const IconCalendar = (p: P) => (
  <Base {...p}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </Base>
);

export const IconTarget = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r="0.6" fill="currentColor" />
  </Base>
);

export const IconFlame = (p: P) => (
  <Base {...p}>
    <path d="M12 21c3.6 0 6-2.5 6-5.8 0-3.8-3-5.7-4-9.2-1.8 1.4-2.6 3.2-2.6 4.8-1-.6-1.6-1.6-1.8-2.8C7.8 9.6 6 12 6 15.2 6 18.5 8.4 21 12 21z" />
  </Base>
);

export const IconCpu = (p: P) => (
  <Base {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
    <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
    <path d="M10 10h4v4h-4z" />
  </Base>
);

export const IconSwap = (p: P) => (
  <Base {...p}>
    <path d="M4 8h13l-3-3M20 16H7l3 3" />
  </Base>
);

export const IconSpark = (p: P) => (
  <Base {...p}>
    <path d="M12 3.5 13.8 10l6.7 2-6.7 2L12 20.5 10.2 14l-6.7-2 6.7-2z" />
  </Base>
);

export const IconWarning = (p: P) => (
  <Base {...p}>
    <path d="M12 4 21 19.5H3z" />
    <path d="M12 10v4M12 16.8h.01" />
  </Base>
);
