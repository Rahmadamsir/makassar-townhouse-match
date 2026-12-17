import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Bell, CheckCircle2, Inbox, Package, RotateCcw, Undo2, Warehouse, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, StatusBadge } from "@/components/app/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { useMe } from "@/lib/me";
import { CONDITION_LABEL, SIZE_LABEL, formatDateTime, friendlyError, type PackageStatus } from "@/lib/titipin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/paket/$id")({
  head: () => pageHead("Detail Paket", "Rincian paket, lokasi penyimpanan, dan riwayat pelacakannya."),
  component: PackageDetailPage,
});

const EVENT_ICON: Record<string, LucideIcon> = {
  diterima: Inbox,
  disimpan: Warehouse,
  notifikasi: Bell,
  sudah_diambil: CheckCircle2,
  bermasalah: AlertTriangle,
  dikembalikan: Undo2,
  menunggu_pengambilan: RotateCcw,
};

type Action = { status: PackageStatus; title: string; description: string; confirm: string };
const ACTIONS: Record<"bermasalah" | "dikembalikan" | "menunggu_pengambilan", Action> = {
  bermasalah: {
    status: "bermasalah",
    title: "Tandai paket bermasalah?",
    description: "Penghuni akan diberi tahu bahwa paket ini perlu perhatian.",
    confirm: "Tandai bermasalah",
  },
  dikembalikan: {
    status: "dikembalikan",
    title: "Kembalikan paket ke ekspedisi?",
    description: "Paket akan dikeluarkan dari rak dan tidak dapat diubah lagi.",
    confirm: "Tandai dikembalikan",
  },
  menunggu_pengambilan: {
    status: "menunggu_pengambilan",
    title: "Masalah sudah selesai?",
    description: "Paket kembali berstatus menunggu pengambilan.",
    confirm: "Ya, siap diambil",
  },
};

function PackageDetailPage() {
  const { id } = Route.useParams();
  const me = useMe();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const validId = /^[0-9a-f-]{36}$/i.test(id);

  const detail = useQuery({
    queryKey: ["packages", "detail", id],
    enabled: validId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("packages")
        .select(
          "*, recipient:profiles!packages_recipient_id_fkey(full_name), room:rooms(number), shelf:storage_shelves(code, name), photos:package_photos(storage_path), events:package_events(id, event_type, title, description, occurred_at, sort_order)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const path = data.photos[0]?.storage_path;
      let photoUrl: string | null = null;
      if (path) {
        const signed = await supabase.storage.from("package-photos").createSignedUrl(path, 3600);
        photoUrl = signed.data?.signedUrl ?? null;
      }
      const events = [...data.events].sort(
        (a, b) => a.occurred_at.localeCompare(b.occurred_at) || a.sort_order - b.sort_order,
      );
      return { ...data, events, photoUrl };
    },
  });

  const change = useMutation({
    mutationFn: async (target: Action) => {
      const { error } = await supabase.rpc("update_package_status", {
        _package_id: id,
        _new_status: target.status,
        _note: note.trim(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Status paket diperbarui");
      setAction(null);
      setNote("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["packages"] }),
        queryClient.invalidateQueries({ queryKey: ["stats"] }),
        queryClient.invalidateQueries({ queryKey: ["shelves"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const back = (
    <Button asChild variant="ghost" className="mb-3 -ml-2 h-11 rounded-xl text-muted-foreground">
      <Link to="/paket">
        <ArrowLeft /> Kembali ke daftar paket
      </Link>
    </Button>
  );

  if (!validId || (detail.isSuccess && !detail.data)) {
    return (
      <div>
        {back}
        <EmptyState title="Paket tidak ditemukan" description="Paket ini tidak ada atau Anda tidak memiliki akses untuk melihatnya." />
      </div>
    );
  }
  if (detail.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56 rounded-xl" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }
  if (detail.isError || !detail.data) {
    return (
      <div>
        {back}
        <ErrorState onRetry={() => void detail.refetch()} />
      </div>
    );
  }

  const p = detail.data;
  const open = p.status === "diterima" || p.status === "menunggu_pengambilan" || p.status === "bermasalah";
  const rows: [string, string][] = [
    ["Penerima", p.recipient?.full_name ?? "-"],
    ["Nomor kamar", p.room?.number ?? "-"],
    ["Jenis paket", p.package_type],
    ["Ukuran", SIZE_LABEL[p.size]],
    ["Kondisi", CONDITION_LABEL[p.condition]],
    ["Lokasi rak", p.shelf ? `${p.shelf.code} · ${p.shelf.name}` : "-"],
    ["Petugas penerima", p.received_by_name || "-"],
    ["Diterima", formatDateTime(p.received_at, me.tz)],
    ...(p.collected_at ? ([["Diambil", formatDateTime(p.collected_at, me.tz)]] as [string, string][]) : []),
  ];

  return (
    <div className="mx-auto max-w-4xl">
      {back}
      <div className="grid gap-4 lg:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border bg-card shadow-card lg:col-span-3">
          {p.photoUrl ? (
            <img src={p.photoUrl} alt={`Foto paket ${p.tracking_number}`} width={800} height={450} className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-[16/7] w-full flex-col items-center justify-center gap-2 bg-secondary text-secondary-foreground">
              <Package className="size-10" />
              <p className="text-xs font-medium">Tidak ada foto paket</p>
            </div>
          )}
          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold tracking-tight">{p.courier}</h1>
                <p className="font-mono text-sm break-all text-muted-foreground">{p.tracking_number}</p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 font-semibold break-words">{value}</dd>
                </div>
              ))}
            </dl>
            {p.notes ? (
              <div className="mt-4 rounded-xl bg-muted p-3 text-sm">
                <p className="text-xs text-muted-foreground">Catatan</p>
                <p className="mt-0.5">{p.notes}</p>
              </div>
            ) : null}
            {me.staff && open ? (
              <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                {p.status === "bermasalah" ? (
                  <Button variant="secondary" className="h-11 rounded-xl" onClick={() => setAction(ACTIONS.menunggu_pengambilan)}>
                    <RotateCcw /> Masalah selesai
                  </Button>
                ) : (
                  <Button variant="outline" className="h-11 rounded-xl" onClick={() => setAction(ACTIONS.bermasalah)}>
                    <AlertTriangle /> Tandai bermasalah
                  </Button>
                )}
                <Button variant="outline" className="h-11 rounded-xl" onClick={() => setAction(ACTIONS.dikembalikan)}>
                  <Undo2 /> Dikembalikan
                </Button>
              </div>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-4 shadow-card sm:p-5 lg:col-span-2">
          <h2 className="text-base font-bold">Riwayat pelacakan</h2>
          <ol className="mt-4">
            {p.events.map((event, index) => {
              const Icon = EVENT_ICON[event.event_type] ?? Package;
              const last = index === p.events.length - 1;
              return (
                <li key={event.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <div className="flex flex-col items-center">
                    <span className={cn("inline-flex size-9 items-center justify-center rounded-full", last ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                      <Icon className="size-4.5" />
                    </span>
                    {!last ? <span className="w-px flex-1 bg-border" /> : null}
                  </div>
                  <div className={cn("min-w-0", !last && "pb-5")}>
                    <p className="text-sm font-bold">{event.title}</p>
                    {event.description ? <p className="text-sm text-muted-foreground">{event.description}</p> : null}
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(event.occurred_at, me.tz)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <AlertDialog open={action !== null} onOpenChange={(o) => (!o ? setAction(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{action?.title}</AlertDialogTitle>
            <AlertDialogDescription>{action?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="status-note">Catatan (opsional)</Label>
            <Textarea id="status-note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-xl" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={change.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (action) change.mutate(action);
              }}
            >
              {change.isPending ? "Menyimpan..." : action?.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
