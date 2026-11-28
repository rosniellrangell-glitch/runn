import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("display inline-flex items-center gap-2 text-xl font-extrabold tracking-tight", className)} aria-label="RUNN">
      <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden>
        <path d="M6 52 L26 12 h12 L18 52z M30 52 L50 12 h12 L42 52z" fill="var(--accent)" />
      </svg>
      RUNN
    </span>
  );
}

type BtnProps = { variant?: "primary" | "ghost" | "quiet" | "danger"; size?: "md" | "lg" };
const btn = ({ variant = "primary", size = "md" }: BtnProps) =>
  cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed select-none",
    size === "lg" ? "h-14 px-7 text-base" : "h-11 px-5 text-sm",
    variant === "primary" && "bg-accent text-on-accent hover:bg-[#4580f0] active:bg-accent-dim",
    variant === "ghost" && "border border-line text-chalk hover:border-mute",
    variant === "quiet" && "text-mute hover:text-chalk",
    variant === "danger" && "border border-danger/50 text-danger hover:bg-danger/10",
  );

export function Button({ variant, size, className, ...rest }: ComponentProps<"button"> & BtnProps) {
  return <button className={cx(btn({ variant, size }), className)} {...rest} />;
}
export function ButtonLink({ variant, size, className, ...rest }: ComponentProps<typeof Link> & BtnProps) {
  return <Link className={cx(btn({ variant, size }), className)} {...rest} />;
}

export function Card({ className, children, as: As = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" | "article" }) {
  return <As className={cx("rounded-[var(--radius-card)] bg-surface p-5 sm:p-6", className)}>{children}</As>;
}

export function Track({ value, max, label, over }: { value: number; max: number; label: string; over?: boolean }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} data-over={over ?? value > max * 1.1}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warn" | "error"; title?: string; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-2xl border px-4 py-3 text-sm leading-relaxed",
        tone === "info" && "border-line bg-raised/50 text-mute",
        tone === "warn" && "border-amber/40 bg-amber/10 text-chalk",
        tone === "error" && "border-danger/50 bg-danger/10 text-chalk",
      )}
    >
      {title && <p className="mb-1 font-semibold text-chalk">{title}</p>}
      {children}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-chalk">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-faint">{hint}</p>}
      {error && <p className="text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-line bg-raised px-4 text-chalk placeholder:text-faint focus:border-accent focus:outline-none aria-[invalid=true]:border-danger";

export function Stat({ value, unit, label }: { value: string | number; unit?: string; label: string }) {
  return (
    <div>
      <p className="display num text-3xl font-extrabold">
        {value}
        {unit && <span className="ml-1 text-base font-semibold text-mute">{unit}</span>}
      </p>
      <p className="mt-1 text-xs text-mute">{label}</p>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[var(--radius-card)] border border-dashed border-line p-6">
      <p className="font-semibold">{title}</p>
      <div className="text-sm text-mute">{children}</div>
      {action}
    </div>
  );
}

export { cx };
