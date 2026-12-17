import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, PackagePlus, Search, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  PACKAGE_LIST_SELECT,
  PackageCard,
  PageHeader,
  StatusBadge,
  type PackageListItem,
} from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { shelvesQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { useMe } from "@/lib/me";
import { COURIERS, PACKAGE_STATUSES, STATUS_META, formatDateTime, zonedDayRange, type PackageStatus } from "@/lib/titipin";

interface PackageSearch {
  q?: string | undefined;
  status?: string | undefined;
  courier?: string | undefined;
  shelf?: string | undefined;
  date?: string | undefined;
  page?: number | undefined;
}

const PAGE_SIZE = 12;
const ALL = "semua";

export const Route = createFileRoute("/_authenticated/paket/")({
  validateSearch: (s: Record<string, unknown>): PackageSearch => {
    const text = (key: string) => {
      const value = s[key];
      return typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : undefined;
    };
    const page = Number(s["page"]);
    return {
      q: text("q"),
      status: text("status"),
      courier: text("courier"),
      shelf: text("shelf"),
      date: text("date"),
      page: Number.isInteger(page) && page > 1 ? page : undefined,
    };
  },
  head: () => pageHead("Paket", "Daftar paket beserta status dan lokasi penyimpanannya."),
  component: PackagesPage,
});

function isStatus(value: string | undefined): value is PackageStatus {
  return PACKAGE_STATUSES.some((s) => s === value);
}

function PackagesPage() {
  const me = useMe();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const page = search.page ?? 1;
  const [term, setTerm] = useState(search.q ?? "");
  useEffect(() => setTerm(search.q ?? ""), [search.q]);

  const shelves = useQuery({ ...shelvesQuery(me.property.id), enabled: me.staff });
  const status = isStatus(search.status) ? search.status : undefined;

  const list = useQuery({
    queryKey: ["packages", "list", me.userId, me.staff, search],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let query = supabase.from("packages").select(PACKAGE_LIST_SELECT, { count: "exact" });
      query = me.staff ? query.eq("property_id", me.property.id) : query.eq("recipient_id", me.userId);
      if (status) query = query.eq("status", status);
      if (search.courier) query = query.eq("courier", search.courier);
      if (search.shelf && me.staff) query = query.eq("shelf_id", search.shelf);
      const range = search.date ? zonedDayRange(search.date, me.tz) : null;
      if (range) query = query.gte("received_at", range.start).lt("received_at", range.end);

      const clean = (search.q ?? "").replace(/[%,()*"\\]/g, " ").trim();
      if (clean) {
        const filters = [`tracking_number.ilike."%${clean}%"`, `courier.ilike."%${clean}%"`];
        if (me.staff) {
          const people = await supabase.from("profiles").select("id").ilike("full_name", `%${clean}%`).limit(25);
          if (people.error) throw people.error;
          if (people.data.length > 0) filters.push(`recipient_id.in.(${people.data.map((p) => p.id).join(",")})`);
        }
        query = query.or(filters.join(","));
      }

      const from = (page - 1) * PAGE_SIZE;
      const { data, error, count } = await query
        .order("received_at", { ascending: false })
        .order("id")
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      return { items: (data ?? []) as unknown as PackageListItem[], total: count ?? 0 };
    },
  });

  const update = (patch: PackageSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch, page: patch.page }), replace: true });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    update({ q: term.trim() || undefined });
  };
  const hasFilter = Boolean(search.q || search.status || search.courier || search.shelf || search.date);
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE_SIZE));
  const pick = (value: string) => (value === ALL ? undefined : value);

  return (
    <div>
      <PageHeader
        title={me.staff ? "Data Paket" : "Paket Saya"}
        description={list.data ? `${list.data.total} paket ditemukan` : "Memuat paket..."}
        action={
          me.staff ? (
            <Button asChild className="h-11 rounded-xl">
              <Link to="/paket/baru">
                <PackagePlus /> <span className="hidden sm:inline">Terima Paket</span>
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="mb-5 space-y-3 rounded-2xl border bg-card p-3 shadow-card sm:p-4">
        <form onSubmit={submit} role="search" className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Cari paket"
              placeholder={me.staff ? "Cari resi, ekspedisi, atau nama penghuni" : "Cari nomor resi atau ekspedisi"}
              className="h-11 rounded-xl pl-10"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary" className="h-11 rounded-xl px-5">
            Cari
          </Button>
        </form>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <Select value={status ?? ALL} onValueChange={(v) => update({ status: pick(v) })}>
            <SelectTrigger aria-label="Filter status" className="h-11 w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua status</SelectItem>
              {PACKAGE_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_META[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={search.courier ?? ALL} onValueChange={(v) => update({ courier: pick(v) })}>
            <SelectTrigger aria-label="Filter ekspedisi" className="h-11 w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua ekspedisi</SelectItem>
              {COURIERS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {me.staff ? (
            <Select value={search.shelf ?? ALL} onValueChange={(v) => update({ shelf: pick(v) })}>
              <SelectTrigger aria-label="Filter rak" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua rak</SelectItem>
                {(shelves.data ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    Rak {s.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Input
            type="date"
            aria-label="Filter tanggal diterima"
            className="h-11 rounded-xl"
            value={search.date ?? ""}
            onChange={(e) => update({ date: e.target.value || undefined })}
          />
          {hasFilter ? (
            <Button
              variant="ghost"
              className="h-11 rounded-xl"
              onClick={() => void navigate({ to: ".", search: {}, replace: true })}
            >
              <X /> Hapus filter
            </Button>
          ) : null}
        </div>
      </div>

      {list.isPending ? (
        <ListSkeleton />
      ) : list.isError ? (
        <ErrorState onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={hasFilter ? "Tidak ada paket yang cocok" : "Belum ada paket"}
          description={
            hasFilter
              ? "Ubah kata kunci atau hapus filter untuk melihat paket lain."
              : me.staff
                ? "Paket yang Anda daftarkan akan muncul di sini."
                : "Paket Anda akan muncul di sini setelah dicatat oleh petugas."
          }
        />
      ) : (
        <>
          <div className={me.staff ? "grid gap-3 sm:grid-cols-2 lg:hidden" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
            {list.data.items.map((item) => (
              <PackageCard key={item.id} item={item} tz={me.tz} showRecipient={me.staff} />
            ))}
          </div>
          {me.staff ? (
            <div className="hidden overflow-hidden rounded-2xl border bg-card shadow-card lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nomor resi</TableHead>
                    <TableHead>Ekspedisi</TableHead>
                    <TableHead>Penerima</TableHead>
                    <TableHead>Kamar</TableHead>
                    <TableHead>Rak</TableHead>
                    <TableHead>Diterima</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs">{item.tracking_number}</TableCell>
                      <TableCell className="font-semibold">{item.courier}</TableCell>
                      <TableCell>{item.recipient?.full_name ?? "-"}</TableCell>
                      <TableCell>{item.room?.number ?? "-"}</TableCell>
                      <TableCell>{item.shelf?.code ?? "-"}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDateTime(item.received_at, me.tz)}</TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm" className="rounded-lg text-primary">
                          <Link to="/paket/$id" params={{ id: item.id }} aria-label={`Detail paket ${item.tracking_number}`}>
                            Detail
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
          {pages > 1 ? (
            <div className="mt-5 flex items-center justify-between gap-3">
              <Button variant="outline" className="h-11 rounded-xl" disabled={page <= 1} onClick={() => update({ page: page - 1 > 1 ? page - 1 : undefined })}>
                <ChevronLeft /> Sebelumnya
              </Button>
              <p className="text-sm text-muted-foreground">
                Halaman {page} dari {pages}
              </p>
              <Button variant="outline" className="h-11 rounded-xl" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>
                Berikutnya <ChevronRight />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
