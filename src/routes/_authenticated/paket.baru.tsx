import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Camera, Check, ChevronsUpDown, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { ErrorState, PageHeader } from "@/components/app/shared";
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
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { membersQuery, shelvesQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { isStaff, useMe } from "@/lib/me";
import {
  CONDITIONS,
  CONDITION_LABEL,
  COURIERS,
  PACKAGE_TYPES,
  SIZES,
  SIZE_LABEL,
  canStore,
  formatDateTime,
  friendlyError,
  type PackageCondition,
  type PackageSize,
} from "@/lib/titipin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/paket/baru")({
  beforeLoad: ({ context }) => {
    if (!isStaff(context.me)) throw redirect({ to: "/beranda" });
  },
  head: () => pageHead("Terima Paket", "Daftarkan paket masuk dan tentukan lokasi penyimpanannya."),
  component: RegisterPackagePage,
});

function nowLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Errors = Partial<Record<"tracking" | "courier" | "recipient" | "type" | "shelf" | "receivedAt" | "photo" | "notes", string | undefined>>;

function FormRow({ label, htmlFor, error, children }: { label: string; htmlFor?: string; error?: string | undefined; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

function RegisterPackagePage() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const members = useQuery(membersQuery(me.property.id));
  const shelves = useQuery(shelvesQuery(me.property.id));

  const [tracking, setTracking] = useState("");
  const [courier, setCourier] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [type, setType] = useState("");
  const [size, setSize] = useState<PackageSize>("kecil");
  const [condition, setCondition] = useState<PackageCondition>("baik");
  const [shelfId, setShelfId] = useState("");
  const [notes, setNotes] = useState("");
  const [receivedAt, setReceivedAt] = useState(nowLocal);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const residents = useMemo(
    () => (members.data ?? []).filter((m) => m.status === "approved" && m.role === "penghuni" && m.room_number),
    [members.data],
  );
  const recipient = residents.find((r) => r.user_id === recipientId);
  const shelf = (shelves.data ?? []).find((s) => s.id === shelfId);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    if (shelf && !canStore(shelf, size)) setShelfId("");
  }, [shelf, size]);

  const choosePhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErrors((e) => ({ ...e, photo: "Berkas harus berupa gambar" }));
    if (file.size > 5 * 1024 * 1024) return setErrors((e) => ({ ...e, photo: "Ukuran foto maksimal 5 MB" }));
    setErrors((e) => ({ ...e, photo: undefined }));
    setPhoto(file);
  };

  const validate = (): boolean => {
    const next: Errors = {};
    const t = tracking.trim();
    if (t.length < 3 || t.length > 60) next.tracking = "Nomor resi harus 3 sampai 60 karakter";
    if (!courier) next.courier = "Pilih nama ekspedisi";
    if (!recipient) next.recipient = "Pilih penghuni penerima";
    if (!type) next.type = "Pilih jenis paket";
    if (!shelf) next.shelf = "Pilih lokasi rak";
    else if (!canStore(shelf, size)) next.shelf = "Rak ini tidak dapat menampung paket tersebut";
    const at = new Date(receivedAt);
    if (Number.isNaN(at.getTime())) next.receivedAt = "Tanggal dan waktu tidak valid";
    else if (at.getTime() > Date.now() + 5 * 60 * 1000) next.receivedAt = "Waktu diterima tidak boleh di masa depan";
    if (notes.length > 500) next.notes = "Catatan maksimal 500 karakter";
    setErrors(next);
    return Object.values(next).every((v) => !v);
  };

  const save = useMutation({
    mutationFn: async () => {
      let path: string | null = null;
      if (photo) {
        const ext = (photo.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        path = `${me.property.id}/${crypto.randomUUID()}.${ext}`;
        const upload = await supabase.storage.from("package-photos").upload(path, photo, { contentType: photo.type });
        if (upload.error) throw new Error("Foto gagal diunggah. Periksa koneksi lalu coba lagi.");
      }
      const { data, error } = await supabase.rpc("register_package", {
        _property_id: me.property.id,
        _tracking_number: tracking.trim(),
        _courier: courier,
        _recipient_id: recipientId,
        _package_type: type,
        _size: size,
        _condition: condition,
        _shelf_id: shelfId,
        _notes: notes.trim(),
        _received_at: new Date(receivedAt).toISOString(),
        // The generated type marks this as required text; the function accepts null when there is no photo.
        _photo_path: path as string,
      });
      if (error) {
        if (path) await supabase.storage.from("package-photos").remove([path]);
        throw error;
      }
      return data;
    },
    onSuccess: async (id) => {
      setConfirmOpen(false);
      toast.success("Paket berhasil didaftarkan", { description: "Penghuni sudah diberi notifikasi di aplikasi." });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["packages"] }),
        queryClient.invalidateQueries({ queryKey: ["stats"] }),
        queryClient.invalidateQueries({ queryKey: ["shelves"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
      await navigate({ to: "/paket/$id", params: { id } });
    },
    onError: (error) => {
      setConfirmOpen(false);
      const message = error instanceof Error && !("code" in error) ? error.message : friendlyError(error);
      toast.error(message);
      if (/resi/i.test(message)) setErrors((e) => ({ ...e, tracking: message }));
      if (/rak/i.test(message)) {
        setErrors((e) => ({ ...e, shelf: message }));
        void queryClient.invalidateQueries({ queryKey: ["shelves"] });
      }
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (validate()) setConfirmOpen(true);
    else toast.error("Periksa kembali isian yang ditandai.");
  };

  if (members.isError || shelves.isError) {
    return <ErrorState onRetry={() => void Promise.all([members.refetch(), shelves.refetch()])} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" className="mb-3 -ml-2 h-11 rounded-xl text-muted-foreground">
        <Link to="/paket">
          <ArrowLeft /> Kembali ke daftar paket
        </Link>
      </Button>
      <PageHeader title="Terima Paket" description="Catat paket masuk. Penghuni akan menerima notifikasi setelah tersimpan." />

      {members.isPending || shelves.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border bg-card p-4 shadow-card sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label="Nomor resi" htmlFor="tracking" error={errors.tracking}>
              <Input id="tracking" className="h-11 rounded-xl font-mono" maxLength={60} value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </FormRow>
            <FormRow label="Nama ekspedisi" error={errors.courier}>
              <Select value={courier} onValueChange={setCourier}>
                <SelectTrigger aria-label="Nama ekspedisi" className="h-11 w-full rounded-xl">
                  <SelectValue placeholder="Pilih ekspedisi" />
                </SelectTrigger>
                <SelectContent>
                  {COURIERS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label="Nama penerima" error={errors.recipient}>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" role="combobox" aria-expanded={pickerOpen} aria-label="Nama penerima" className="h-11 w-full justify-between rounded-xl font-normal">
                    <span className={cn("truncate", !recipient && "text-muted-foreground")}>
                      {recipient ? recipient.full_name : "Cari penghuni"}
                    </span>
                    <ChevronsUpDown className="opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Ketik nama atau nomor kamar" />
                    <CommandList>
                      <CommandEmpty>Penghuni tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {residents.map((r) => (
                          <CommandItem
                            key={r.user_id}
                            value={`${r.full_name} ${r.room_number}`}
                            onSelect={() => {
                              setRecipientId(r.user_id);
                              setPickerOpen(false);
                            }}
                          >
                            <Check className={cn(r.user_id === recipientId ? "opacity-100" : "opacity-0")} />
                            <span className="truncate">{r.full_name}</span>
                            <span className="ml-auto text-xs text-muted-foreground">Kamar {r.room_number}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {residents.length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada penghuni aktif. Setujui pendaftaran penghuni terlebih dahulu.</p>
              ) : null}
            </FormRow>
            <FormRow label="Nomor kamar" htmlFor="room">
              <Input id="room" readOnly className="h-11 rounded-xl bg-muted" value={recipient?.room_number ?? ""} placeholder="Terisi otomatis" />
            </FormRow>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormRow label="Jenis paket" error={errors.type}>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger aria-label="Jenis paket" className="h-11 w-full rounded-xl">
                  <SelectValue placeholder="Pilih jenis" />
                </SelectTrigger>
                <SelectContent>
                  {PACKAGE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
            <FormRow label="Ukuran paket">
              <Select value={size} onValueChange={(v) => setSize(v as PackageSize)}>
                <SelectTrigger aria-label="Ukuran paket" className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIZES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SIZE_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
            <FormRow label="Kondisi paket">
              <Select value={condition} onValueChange={(v) => setCondition(v as PackageCondition)}>
                <SelectTrigger aria-label="Kondisi paket" className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CONDITION_LABEL[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label="Lokasi rak" error={errors.shelf}>
              <Select value={shelfId} onValueChange={setShelfId}>
                <SelectTrigger aria-label="Lokasi rak" className="h-11 w-full rounded-xl">
                  <SelectValue placeholder="Pilih rak" />
                </SelectTrigger>
                <SelectContent>
                  {(shelves.data ?? []).map((s) => {
                    const ok = canStore(s, size);
                    const reason = !s.is_active
                      ? "nonaktif"
                      : !s.supported_sizes.includes(size)
                        ? `tidak untuk ukuran ${SIZE_LABEL[size].toLowerCase()}`
                        : s.current_count >= s.max_capacity
                          ? "penuh"
                          : `sisa ${s.max_capacity - s.current_count} tempat`;
                    return (
                      <SelectItem key={s.id} value={s.id} disabled={!ok}>
                        {s.code} · {s.name} ({reason})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {(shelves.data ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Belum ada rak.{" "}
                  <Link to="/rak" className="font-semibold text-primary underline">
                    Tambah rak
                  </Link>
                </p>
              ) : null}
            </FormRow>
            <FormRow label="Tanggal dan waktu diterima" htmlFor="receivedAt" error={errors.receivedAt}>
              <Input id="receivedAt" type="datetime-local" className="h-11 rounded-xl" value={receivedAt} max={nowLocal()} onChange={(e) => setReceivedAt(e.target.value)} />
            </FormRow>
          </div>

          <FormRow label="Foto paket (opsional)" error={errors.photo}>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => choosePhoto(e.target.files?.[0])} />
            <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => choosePhoto(e.target.files?.[0])} />
            {preview ? (
              <div className="relative overflow-hidden rounded-xl border">
                <img src={preview} alt="Pratinjau foto paket" width={640} height={360} className="aspect-video w-full object-cover" />
                <Button type="button" variant="destructive" size="sm" className="absolute top-2 right-2 rounded-lg" onClick={() => setPhoto(null)}>
                  <Trash2 /> Hapus
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => cameraRef.current?.click()}>
                  <Camera /> Ambil foto
                </Button>
                <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => galleryRef.current?.click()}>
                  <ImagePlus /> Pilih gambar
                </Button>
              </div>
            )}
          </FormRow>

          <FormRow label="Catatan tambahan (opsional)" htmlFor="notes" error={errors.notes}>
            <Textarea id="notes" className="rounded-xl" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormRow>

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            <Button asChild variant="outline" className="h-12 rounded-xl">
              <Link to="/paket">Batal</Link>
            </Button>
            <Button type="submit" className="h-12 rounded-xl px-6 text-base">
              Simpan paket
            </Button>
          </div>
        </form>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={(o) => (!save.isPending ? setConfirmOpen(o) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Simpan paket ini?</AlertDialogTitle>
            <AlertDialogDescription>Pastikan data sudah benar sebelum disimpan.</AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Resi</dt>
            <dd className="font-mono font-semibold break-all">{tracking.trim()}</dd>
            <dt className="text-muted-foreground">Ekspedisi</dt>
            <dd className="font-semibold">{courier}</dd>
            <dt className="text-muted-foreground">Penerima</dt>
            <dd className="font-semibold">
              {recipient?.full_name} · Kamar {recipient?.room_number}
            </dd>
            <dt className="text-muted-foreground">Rak</dt>
            <dd className="font-semibold">{shelf ? `${shelf.code} · ${shelf.name}` : "-"}</dd>
            <dt className="text-muted-foreground">Diterima</dt>
            <dd className="font-semibold">{formatDateTime(new Date(receivedAt).toISOString(), me.tz)}</dd>
          </dl>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>Periksa lagi</AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending}
              onClick={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              {save.isPending ? <Loader2 className="animate-spin" /> : null}
              Ya, simpan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
