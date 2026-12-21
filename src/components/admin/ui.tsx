import type { ReactNode } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export function PageTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="font-display text-2xl font-semibold text-foreground">
        {children}
      </h1>
      {action}
    </div>
  );
}

export function Loading() {
  return <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-primary" />;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border bg-background p-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function Panel({
  title,
  children,
  className = "",
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`space-y-3 rounded-xl border border-border bg-background p-4 ${className}`}
    >
      {title && <h2 className="text-sm font-semibold text-foreground">{title}</h2>}
      {children}
    </section>
  );
}

export function Pill({
  value,
  tone = "muted",
}: {
  value: string;
  tone?: "muted" | "good" | "bad" | "warn" | "info";
}) {
  const cls = {
    muted: "bg-muted text-muted-foreground",
    good: "bg-success/15 text-success",
    bad: "bg-destructive/10 text-destructive",
    warn: "bg-accent/20 text-accent-foreground",
    info: "bg-primary/10 text-primary",
  }[tone];
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {value
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  href,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  href?: string;
}) {
  const body = (
    <>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </>
  );
  const cls = "block rounded-xl border border-border bg-background p-3";
  if (!href) return <div className={cls}>{body}</div>;
  return (
    <Link href={href} className={`${cls} transition-colors hover:border-primary/50`}>
      {body}
    </Link>
  );
}

export function Bars({
  data,
  format = (n) => String(n),
}: {
  data: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length)
    return <p className="text-sm text-muted-foreground">No data yet.</p>;
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="text-sm">
          <div className="flex justify-between gap-2">
            <span className="truncate text-foreground">{d.label}</span>
            <span className="shrink-0 font-medium text-foreground">
              {format(d.value)}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Columns({
  data,
  format = (n) => String(n),
}: {
  data: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-40 items-end gap-1">
      {data.map((d) => (
        <div
          key={d.label}
          className="flex min-w-0 flex-1 flex-col items-center gap-1"
          title={`${d.label}: ${format(d.value)}`}
        >
          <span className="text-[10px] text-muted-foreground">
            {d.value ? format(d.value) : ""}
          </span>
          <div
            className="w-full rounded-t bg-primary/80"
            style={{
              height: `${Math.max(2, (d.value / max) * 110)}px`,
              opacity: d.value ? 1 : 0.25,
            }}
          />
          <span className="w-full truncate text-center text-[10px] text-muted-foreground">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
