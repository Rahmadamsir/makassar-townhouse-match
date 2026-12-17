import { Link } from "@tanstack/react-router";
import { ChevronRight, Clock, MapPin, Package, User } from "lucide-react";
import type { ReactNode } from "react";

import { PackageIllustration } from "@/components/app/brand";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_META, TONE_CLASS, formatDateTime, initials, type PackageStatus, type Tone } from "@/lib/titipin";
import { cn } from "@/lib/utils";

export const PACKAGE_LIST_SELECT =
  "id, tracking_number, courier, status, received_at, size, package_type, recipient:profiles!packages_recipient_id_fkey(full_name), room:rooms(number), shelf:storage_shelves(code, name)" as const;

export interface PackageListItem {
  id: string;
  tracking_number: string;
  courier: string;
  status: PackageStatus;
  received_at: string;
  recipient: { full_name: string } | null;
  room: { number: string } | null;
  shelf: { code: string; name: string } | null;
}

export function ToneBadge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: PackageStatus }) {
  const meta = STATUS_META[status];
  return (
    <ToneBadge tone={meta.tone}>
      <span className="size-1.5 rounded-full bg-current" />
      {meta.label}
    </ToneBadge>
  );
}

export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground",
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
      <PackageIllustration badge={false} className="h-28 w-36 text-primary/50" />
      <p className="mt-4 text-base font-bold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-2xl border bg-card px-6 py-8 text-center">
      <p className="font-bold">Data gagal dimuat</p>
      <p className="mt-1 text-sm text-muted-foreground">Periksa koneksi internet Anda lalu coba lagi.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground"
      >
        Coba lagi
      </button>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "info",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-xl [&_svg]:size-4.5", TONE_CLASS[tone])}>
          {icon}
        </span>
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function PackageCard({ item, tz, showRecipient }: { item: PackageListItem; tz: string; showRecipient: boolean }) {
  return (
    <Link
      to="/paket/$id"
      params={{ id: item.id }}
      className="group block rounded-2xl border bg-card p-4 shadow-card transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <Package className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold">{item.courier}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{item.tracking_number}</p>
        </div>
        <StatusBadge status={item.status} />
      </div>
      <div className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
        {showRecipient ? (
          <p className="flex items-center gap-2">
            <User className="size-4 shrink-0" />
            <span className="truncate">
              {item.recipient?.full_name ?? "Penghuni"} · Kamar {item.room?.number ?? "-"}
            </span>
          </p>
        ) : null}
        <p className="flex items-center gap-2">
          <Clock className="size-4 shrink-0" />
          <span className="truncate">{formatDateTime(item.received_at, tz)}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0" />
          <span className="truncate">{item.shelf ? `Rak ${item.shelf.code} · ${item.shelf.name}` : "Belum ada lokasi rak"}</span>
        </p>
      </div>
      <p className="mt-3 flex items-center justify-end gap-1 text-sm font-semibold text-primary">
        Detail <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </p>
    </Link>
  );
}
