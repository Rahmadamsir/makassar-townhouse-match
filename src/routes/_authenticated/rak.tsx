import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Loader2, Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton, PageHeader, ToneBadge } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { shelvesQuery, type Shelf } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { isStaff, useMe } from "@/lib/me";
import { SHELF_STATE_META, SIZES, SIZE_LABEL, friendlyError, shelfState, type PackageSize } from "@/lib/titipin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/rak")({
  beforeLoad: ({ context }) => {
    if (!isStaff(context.me)) throw redirect({ to: "/beranda" });
  },
  head: () => pageHead("Data Rak", "Kelola rak penyimpanan paket dan pantau kapasitasnya."),
  component: ShelvesPage,
});

interface Draft {
  id: string | null;
  code: string;
  name: string;
  capacity: string;
  sizes: PackageSize[];
  active: boolean;
  count: number;
}

const NEW: Draft = { id: null, code: "", name: "", capacity: "10", sizes: ["kecil", "sedang", "besar"], active: true, count: 0 };

function ShelvesPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const shelves = useQuery(shelvesQuery(me.property.id));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const values = {
        code: d.code.trim().toUpperCase(),
        name: d.name.trim(),
        max_capacity: Number(d.capacity),
        supported_sizes: d.sizes,
        is_active: d.active,
      };
      const result = d.id
        ? await supabase.from("storage_shelves").update(values).eq("id", d.id)
        : await supabase.from("storage_shelves").insert({ ...values, property_id: me.property.id });
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      toast.success("Rak tersimpan");
      setDraft(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["shelves"] }),
        queryClient.invalidateQueries({ queryKey: ["stats"] }),
      ]);
    },
    onError: (e) => {
      const code = e && typeof e === "object" && "code" in e ? String(e.code) : "";
      setError(code === "23505" ? "Kode rak ini sudah dipakai" : friendlyError(e));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const capacity = Number(draft.capacity);
    if (draft.code.trim().length < 1 || draft.code.trim().length > 10) return setError("Kode rak harus 1 sampai 10 karakter");
    if (draft.name.trim().length < 2 || draft.name.trim().length > 60) return setError("Nama rak harus 2 sampai 60 karakter");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return setError("Kapasitas harus angka 1 sampai 500");
    if (capacity < draft.count) return setError(`Kapasitas tidak boleh kurang dari ${draft.count} paket yang sedang tersimpan`);
    if (draft.sizes.length === 0) return setError("Pilih minimal satu ukuran paket");
    setError("");
    save.mutate(draft);
  };

  const edit = (s: Shelf) => {
    setError("");
    setDraft({ id: s.id, code: s.code, name: s.name, capacity: String(s.max_capacity), sizes: s.supported_sizes, active: s.is_active, count: s.current_count });
  };

  return (
    <div>
      <PageHeader
        title="Data Rak"
        description="Jumlah paket di setiap rak diperbarui otomatis."
        action={
          <Button className="h-11 rounded-xl" onClick={() => { setError(""); setDraft(NEW); }}>
            <Plus /> <span className="hidden sm:inline">Tambah rak</span>
          </Button>
        }
      />

      {shelves.isPending ? (
        <ListSkeleton />
      ) : shelves.isError ? (
        <ErrorState onRetry={() => void shelves.refetch()} />
      ) : shelves.data.length === 0 ? (
        <EmptyState title="Belum ada rak" description="Tambahkan rak agar paket masuk dapat diberi lokasi penyimpanan." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shelves.data.map((s) => {
            const meta = SHELF_STATE_META[shelfState(s)];
            const pct = Math.min(100, Math.round((s.current_count / s.max_capacity) * 100));
            return (
              <li key={s.id} className={cn("rounded-2xl border bg-card p-4 shadow-card", !s.is_active && "opacity-70")}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold tracking-tight">{s.code}</p>
                    <p className="truncate text-sm text-muted-foreground">{s.name}</p>
                  </div>
                  <ToneBadge tone={meta.tone}>{meta.label}</ToneBadge>
                </div>
                <div className="mt-4 h-2.5 rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Keterisian rak ${s.code}`}>
                  <div className={cn("h-2.5 rounded-full", meta.bar)} style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-sm">
                  <span className="font-bold tabular-nums">{s.current_count}</span> dari {s.max_capacity} terisi ·{" "}
                  <span className="text-muted-foreground">sisa {Math.max(0, s.max_capacity - s.current_count)}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Ukuran: {s.supported_sizes.map((z) => SIZE_LABEL[z]).join(", ")}</p>
                <Button variant="outline" className="mt-4 h-11 w-full rounded-xl" onClick={() => edit(s)} aria-label={`Ubah rak ${s.code}`}>
                  <Pencil /> Ubah
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={draft !== null} onOpenChange={(o) => (!o && !save.isPending ? setDraft(null) : undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Ubah rak" : "Tambah rak"}</DialogTitle>
            <DialogDescription>Rak nonaktif tidak dapat dipilih saat menerima paket.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="shelf-code">Kode rak</Label>
                  <Input id="shelf-code" className="h-11 rounded-xl uppercase" maxLength={10} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="shelf-name">Nama rak</Label>
                  <Input id="shelf-name" className="h-11 rounded-xl" maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="shelf-capacity">Kapasitas maksimal (jumlah paket)</Label>
                <Input id="shelf-capacity" type="number" inputMode="numeric" min={1} max={500} className="h-11 rounded-xl" value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} />
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Ukuran paket yang didukung</legend>
                <div className="flex flex-wrap gap-4">
                  {SIZES.map((z) => (
                    <label key={z} className="flex min-h-11 items-center gap-2 text-sm">
                      <Checkbox
                        checked={draft.sizes.includes(z)}
                        onCheckedChange={(checked) =>
                          setDraft({ ...draft, sizes: checked === true ? SIZES.filter((x) => x === z || draft.sizes.includes(x)) : draft.sizes.filter((x) => x !== z) })
                        }
                      />
                      {SIZE_LABEL[z]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex items-center justify-between rounded-xl border p-3">
                <Label htmlFor="shelf-active">Rak aktif</Label>
                <Switch id="shelf-active" checked={draft.active} onCheckedChange={(v) => setDraft({ ...draft, active: v })} />
              </div>
              {error ? (
                <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger-strong">
                  {error}
                </p>
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" className="h-11 rounded-xl" disabled={save.isPending} onClick={() => setDraft(null)}>
                  Batal
                </Button>
                <Button type="submit" className="h-11 rounded-xl" disabled={save.isPending}>
                  {save.isPending ? <Loader2 className="animate-spin" /> : null} Simpan
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
