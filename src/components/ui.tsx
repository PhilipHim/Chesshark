import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const VARIANT: Record<Variant, string> = {
  primary: "bg-coral text-white active:bg-coral-press disabled:opacity-40",
  secondary: "bg-surface-2 text-ink active:bg-elevated disabled:opacity-40",
  ghost: "text-muted active:text-ink disabled:opacity-40",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "h-13 px-6 text-[17px]" : size === "sm" ? "h-9 px-3.5 text-[14px]" : "h-11 px-4 text-[15px]";
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors ${s} ${VARIANT[variant]} ${className}`}
      {...rest}
    />
  );
}

export function IconButton({
  label,
  className = "",
  active,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex h-11 min-w-11 items-center justify-center rounded-xl transition-colors ${
        active ? "bg-coral text-white" : "bg-surface-2 text-ink active:bg-elevated"
      } disabled:opacity-35 ${className}`}
      {...rest}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  back?: { href?: string; onClick?: () => void; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="safe-top mb-5 lg:pt-8">
      {back &&
        (back.href ? (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[15px] text-muted hover:text-ink">
            <span aria-hidden>‹</span> {back.label}
          </Link>
        ) : (
          <button onClick={back.onClick} className="mb-2 inline-flex items-center gap-1 text-[15px] text-muted hover:text-ink">
            <span aria-hidden>‹</span> {back.label}
          </button>
        ))}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[30px] font-bold leading-tight tracking-tight lg:text-[34px]">{title}</h1>
          {subtitle && <div className="mt-1 text-[15px] text-muted">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Section({ title, children, aside }: { title?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mb-7">
      {title && (
        <div className="mb-2.5 flex items-baseline justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-surface ${className}`}>{children}</div>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-xl bg-surface p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-9 flex-1 rounded-lg text-[14px] font-semibold transition-colors ${
            value === o.value ? "bg-elevated text-ink shadow-sm" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 px-4 py-2">
      <span className="text-[15px]">{label}</span>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors ${
          checked ? "bg-seal" : "bg-elevated"
        }`}
      >
        <span
          className={`absolute left-0 top-[2px] h-[26px] w-[26px] rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </label>
  );
}

export function ProgressBar({ value, tone = "coral" }: { value: number; tone?: "coral" | "good" }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-canvas/70">
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${tone === "good" ? "bg-good" : "bg-coral"}`}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  );
}

/** Two-pane layout: board left, panel right on desktop; stacked on phone and tablet. */
export function BoardLayout({ board, panel }: { board: ReactNode; panel: ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-180px))] md:max-w-[600px] lg:sticky lg:top-6 lg:max-w-[min(100%,calc(100dvh-96px))]">
        {board}
      </div>
      <div className="mx-auto mt-4 w-full max-w-[600px] lg:mt-0 lg:max-w-none">{panel}</div>
    </div>
  );
}
