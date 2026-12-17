import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlarmClock,
  Bell,
  Boxes,
  CheckCircle2,
  Clock,
  History,
  Hourglass,
  Package,
  PackageCheck,
  PackagePlus,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { PackageIllustration } from "@/components/app/brand";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  PACKAGE_LIST_SELECT,
  PackageCard,
  StatCard,
  type PackageListItem,
} from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { activityQuery, statsQuery, type PropertyStats } from "@/lib/data";
import { useMe } from "@/lib/me";
import { firstName, formatDay, formatRelative, greeting, todayInTz, zonedDayRange } from "@/lib/titipin";

function QuickAction({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children?: never }) {
  return (
    <span className="flex h-full flex-col items-center gap-2 rounded-2xl border bg-card p-3 text-center shadow-card transition-colors hover:border-primary/40">
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
        <Icon className="size-5" />
      </span>
      <span className="text-xs leading-tight font-semibold sm:text-sm">{label}</span>
    </span>
  );
}

const actionLink = "rounded-2xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";

export function ResidentHome() {
  const me = useMe();
  const summary = useQuery({
    queryKey: ["packages", "resident-summary", me.userId, me.tz],
    queryFn: async () => {
      const today = zonedDayRange(todayInTz(me.tz), me.tz);
      const base = () => supabase.from("packages").select("id", { count: "exact", head: true }).eq("recipient_id", me.userId);
      const [waiting, fresh, collected, recent] = await Promise.all([
        base().in("status", ["diterima", "menunggu_pengambilan"]),
        base().gte("received_at", today?.start ?? new Date().toISOString()),
        base().eq("status", "sudah_diambil"),
        supabase
          .from("packages")
          .select(PACKAGE_LIST_SELECT)
          .eq("recipient_id", me.userId)
          .order("received_at", { ascending: false })
          .order("id")
          .limit(4),
      ]);
      const failed = waiting.error ?? fresh.error ?? collected.error ?? recent.error;
      if (failed) throw failed;
      return {
        waiting: waiting.count ?? 0,
        fresh: fresh.count ?? 0,
        collected: collected.count ?? 0,
        recent: (recent.data ?? []) as unknown as PackageListItem[],
      };
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">{greeting(me.tz)},</p>
        <h1 className="text-2xl font-extrabold tracking-tight">{firstName(me.fullName) || "Penghuni"}!</h1>
      </div>

      <section aria-label="Ringkasan paket" className="relative overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground shadow-float sm:p-6">
        <PackageIllustration className="pointer-events-none absolute -right-4 -bottom-3 h-32 w-40 opacity-90 sm:h-40 sm:w-52" />
        <p className="text-sm font-medium opacity-90">Paket menunggu diambil</p>
        {summary.isPending ? (
          <Skeleton className="mt-2 h-12 w-20 bg-primary-foreground/25" />
        ) : (
          <p className="mt-1 text-5xl font-extrabold tracking-tight tabular-nums">{summary.data?.waiting ?? "-"}</p>
        )}
        <dl className="mt-4 flex gap-6 text-sm">
          <div>
            <dt className="opacity-80">Baru hari ini</dt>
            <dd className="text-lg font-bold tabular-nums">{summary.data?.fresh ?? "-"}</dd>
          </div>
          <div>
            <dt className="opacity-80">Sudah diambil</dt>
            <dd className="text-lg font-bold tabular-nums">{summary.data?.collected ?? "-"}</dd>
          </div>
        </dl>
        <Button asChild variant="secondary" className="relative mt-5 h-11 rounded-xl bg-background px-5 text-foreground hover:bg-background/90">
          <Link to="/paket">Lihat Paket</Link>
        </Button>
      </section>

      <section aria-label="Aksi cepat" className="grid grid-cols-4 gap-2 sm:gap-3">
        <Link to="/paket" className={actionLink}>
          <QuickAction icon={Package} label="Paket Saya" />
        </Link>
        <Link to="/paket" search={{ status: "menunggu_pengambilan" }} className={actionLink}>
          <QuickAction icon={Hourglass} label="Menunggu" />
        </Link>
        <Link to="/paket" search={{ status: "sudah_diambil" }} className={actionLink}>
          <QuickAction icon={History} label="Riwayat" />
        </Link>
        <Link to="/notifikasi" className={actionLink}>
          <QuickAction icon={Bell} label="Notifikasi" />
        </Link>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Paket Terbaru</h2>
          <Link to="/paket" className="text-sm font-semibold text-primary hover:underline">
            Lihat semua
          </Link>
        </div>
        {summary.isPending ? (
          <ListSkeleton rows={2} />
        ) : summary.isError ? (
          <ErrorState onRetry={() => void summary.refetch()} />
        ) : summary.data.recent.length === 0 ? (
          <EmptyState title="Belum ada paket" description="Paket Anda akan muncul di sini setelah dicatat oleh petugas." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {summary.data.recent.map((item) => (
              <PackageCard key={item.id} item={item} tz={me.tz} showRecipient={false} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function RecentActivity() {
  const me = useMe();
  const activity = useQuery(activityQuery(me.property.id, 6));
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
      <h2 className="text-base font-bold">Aktivitas terbaru</h2>
      {activity.isPending ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
        </div>
      ) : activity.isError ? (
        <p className="mt-3 text-sm text-muted-foreground">Aktivitas gagal dimuat.</p>
      ) : activity.data.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
      ) : (
        <ul className="mt-3 divide-y">
          {activity.data.map((log) => (
            <li key={log.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold">{log.action}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {log.actor_name || "Sistem"}
                  {log.package_ref ? ` · ${log.package_ref}` : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(log.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatsGridSkeleton({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  );
}

export function StaffHome() {
  const me = useMe();
  const navigate = useNavigate();
  const stats = useQuery(statsQuery(me.property.id));
  const [term, setTerm] = useState("");

  const search = (event: FormEvent) => {
    event.preventDefault();
    void navigate({ to: "/paket", search: term.trim() ? { q: term.trim() } : {} });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">{greeting(me.tz)},</p>
        <h1 className="text-2xl font-extrabold tracking-tight">{firstName(me.fullName) || "Petugas"}</h1>
      </div>

      <form onSubmit={search} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Cari paket"
            placeholder="Cari nomor resi, ekspedisi, atau nama penghuni"
            className="h-12 rounded-xl bg-card pl-10"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-12 rounded-xl px-5">
          Cari
        </Button>
      </form>

      {stats.isPending ? (
        <StatsGridSkeleton count={4} />
      ) : stats.isError ? (
        <ErrorState onRetry={() => void stats.refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Paket masuk hari ini" value={stats.data.today_in} icon={<PackagePlus />} tone="info" />
          <StatCard label="Paket belum diambil" value={stats.data.waiting} icon={<Hourglass />} tone="warning" />
          <StatCard label="Paket sudah diserahkan" value={stats.data.collected} icon={<PackageCheck />} tone="success" />
          <StatCard label="Tersimpan lebih dari 3 hari" value={stats.data.over_3_days} icon={<AlarmClock />} tone="danger" />
        </div>
      )}

      <section aria-label="Aksi utama" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link to="/paket/baru" className={actionLink}>
          <QuickAction icon={PackagePlus} label="Terima Paket" />
        </Link>
        <Link to="/paket" className={actionLink}>
          <QuickAction icon={Search} label="Cari Paket" />
        </Link>
        <Link to="/rak" className={actionLink}>
          <QuickAction icon={Boxes} label="Kelola Rak" />
        </Link>
        <Link to="/penghuni" className={actionLink}>
          <QuickAction icon={Users} label="Data Penghuni" />
        </Link>
      </section>

      <RecentActivity />
    </div>
  );
}

const STATUS_SLICES: { key: keyof Pick<PropertyStats, "waiting" | "collected" | "problem" | "returned">; label: string; color: string }[] = [
  { key: "waiting", label: "Menunggu", color: "var(--chart-3)" },
  { key: "collected", label: "Sudah diambil", color: "var(--chart-2)" },
  { key: "problem", label: "Bermasalah", color: "var(--chart-4)" },
  { key: "returned", label: "Dikembalikan", color: "var(--chart-5)" },
];

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  color: "var(--popover-foreground)",
  fontSize: 12,
};

export function AdminHome() {
  const me = useMe();
  const stats = useQuery(statsQuery(me.property.id));

  if (stats.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56 rounded-xl" />
        <StatsGridSkeleton count={8} />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (stats.isError) return <ErrorState onRetry={() => void stats.refetch()} />;

  const s = stats.data;
  const capacityPct = s.capacity_total > 0 ? Math.round((s.capacity_used / s.capacity_total) * 100) : 0;
  const arrivals = s.arrivals_7d.map((d) => ({ label: formatDay(`${d.date}T12:00:00Z`, "UTC"), count: d.count }));
  const slices = STATUS_SLICES.map((slice) => ({ ...slice, value: s[slice.key] })).filter((slice) => slice.value > 0);
  const topCourier = s.couriers[0]?.count ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{greeting(me.tz)}, {firstName(me.fullName)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
        </div>
        <Button asChild className="h-11 rounded-xl">
          <Link to="/paket/baru">
            <PackagePlus /> Terima Paket
          </Link>
        </Button>
      </div>

      {s.pending_residents > 0 ? (
        <Link
          to="/penghuni"
          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-warning-soft p-4 text-warning-strong focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <UserPlus className="size-5" />
          <p className="min-w-0 text-sm font-semibold">{s.pending_residents} pendaftaran penghuni menunggu persetujuan Anda</p>
          <span className="text-sm font-bold underline">Tinjau</span>
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total paket" value={s.total} icon={<Package />} tone="info" hint={`${s.today_in} masuk hari ini`} />
        <StatCard label="Paket menunggu" value={s.waiting} icon={<Hourglass />} tone="warning" hint={`${s.over_3_days} lebih dari 3 hari`} />
        <StatCard label="Paket selesai" value={s.collected} icon={<CheckCircle2 />} tone="success" hint={`${s.today_collected} diserahkan hari ini`} />
        <StatCard label="Bermasalah" value={s.problem} icon={<AlarmClock />} tone="danger" hint={`${s.returned} dikembalikan`} />
        <StatCard label="Total penghuni" value={s.residents} icon={<Users />} tone="info" />
        <StatCard label="Total petugas" value={s.staff} icon={<ShieldCheck />} tone="info" hint="Termasuk administrator" />
        <StatCard label="Kapasitas penyimpanan" value={`${capacityPct}%`} icon={<Warehouse />} tone={capacityPct >= 80 ? "warning" : "success"} hint={`${s.capacity_used} dari ${s.capacity_total} tempat terisi`} />
        <StatCard
          label="Rata-rata waktu tunggu"
          value={s.avg_wait_hours === null ? "-" : `${s.avg_wait_hours} jam`}
          icon={<Clock />}
          tone="muted"
          hint="Dari diterima sampai diambil"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:col-span-3">
          <h2 className="text-base font-bold">Paket masuk 7 hari terakhir</h2>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={arrivals} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={tooltipStyle} formatter={(value) => [`${String(value)} paket`, "Masuk"]} />
                <Bar dataKey="count" fill="var(--chart-1)" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:col-span-2">
          <h2 className="text-base font-bold">Status paket</h2>
          {slices.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Belum ada paket tercatat.</p>
          ) : (
            <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              <div className="size-36">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={slices} dataKey="value" nameKey="label" innerRadius={42} outerRadius={66} paddingAngle={2} strokeWidth={0}>
                      {slices.map((slice) => (
                        <Cell key={slice.key} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [`${String(value)} paket`, String(name)]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-sm">
                {slices.map((slice) => (
                  <li key={slice.key} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} />
                      <span className="truncate">{slice.label}</span>
                    </span>
                    <span className="font-bold tabular-nums">{slice.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
          <h2 className="text-base font-bold">Sebaran ekspedisi</h2>
          {s.couriers.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Belum ada paket tercatat.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {s.couriers.map((c) => (
                <li key={c.courier} className="text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-medium">{c.courier}</span>
                    <span className="font-bold tabular-nums">{c.count}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${topCourier > 0 ? (c.count / topCourier) * 100 : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <RecentActivity />
      </div>
    </div>
  );
}
