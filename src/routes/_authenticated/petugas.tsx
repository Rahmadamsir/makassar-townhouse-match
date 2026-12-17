import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Loader2, MailPlus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ErrorState, InitialsAvatar, ListSkeleton, PageHeader, ToneBadge } from "@/components/app/shared";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { membersQuery, type Member } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { isAdmin, useMe } from "@/lib/me";
import { ROLE_LABEL, formatDateTime, friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/_authenticated/petugas")({
  beforeLoad: ({ context }) => {
    if (!isAdmin(context.me)) throw redirect({ to: "/beranda" });
  },
  head: () => pageHead("Data Petugas", "Kelola akun petugas dan administrator tempat tinggal Anda."),
  component: StaffPage,
});

function StaffPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const members = useQuery(membersQuery(me.property.id));
  const invitations = useQuery({
    queryKey: ["invitations", me.property.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff_invitations")
        .select("id, email, role, created_at")
        .eq("property_id", me.property.id)
        .is("accepted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"petugas" | "admin">("petugas");
  const [emailError, setEmailError] = useState("");
  const [removing, setRemoving] = useState<Member | null>(null);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: membersQuery(me.property.id).queryKey }),
      queryClient.invalidateQueries({ queryKey: ["invitations"] }),
      queryClient.invalidateQueries({ queryKey: ["stats"] }),
      queryClient.invalidateQueries({ queryKey: ["activity"] }),
    ]);

  const invite = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("invite_staff", { _property_id: me.property.id, _email: email.trim(), _role: role });
      if (error) throw error;
      return data;
    },
    onSuccess: async (result) => {
      toast.success(
        result === "granted" ? "Akses diberikan ke akun yang sudah terdaftar" : "Undangan tersimpan",
        result === "granted" ? undefined : { description: "Peran aktif otomatis saat orang ini mendaftar dengan email tersebut." },
      );
      setEmail("");
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("staff_invitations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Undangan dibatalkan");
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const remove = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("remove_staff", { _property_id: me.property.id, _user_id: userId });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Akses petugas dicabut");
      setRemoving(null);
      await refresh();
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setEmailError("Format email tidak valid");
      return;
    }
    setEmailError("");
    invite.mutate();
  };

  const staff = (members.data ?? []).filter((m) => m.status === "approved" && m.role !== "penghuni");

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Data Petugas" description="Hanya administrator yang dapat menambah atau mencabut akses petugas." />

      <form onSubmit={submit} noValidate className="mb-6 rounded-2xl border bg-card p-4 shadow-card sm:p-5">
        <h2 className="text-base font-bold">Tambah petugas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Masukkan email orang tersebut. Peran aktif saat ia mendaftar atau langsung jika akunnya sudah ada. TitipIn tidak
          mengirim email undangan, jadi beri tahu orangnya secara langsung.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto] sm:items-start">
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input id="invite-email" type="email" className="h-11 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} />
            {emailError ? <p className="text-sm font-medium text-destructive">{emailError}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Peran</Label>
            <Select value={role} onValueChange={(v) => setRole(v === "admin" ? "admin" : "petugas")}>
              <SelectTrigger aria-label="Peran" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="petugas">Petugas</SelectItem>
                <SelectItem value="admin">Administrator</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="h-11 rounded-xl sm:mt-[1.625rem]" disabled={invite.isPending}>
            {invite.isPending ? <Loader2 className="animate-spin" /> : <MailPlus />} Tambah
          </Button>
        </div>
      </form>

      {members.isPending ? (
        <ListSkeleton rows={3} />
      ) : members.isError ? (
        <ErrorState onRetry={() => void members.refetch()} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {staff.map((m) => (
            <li key={m.membership_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
              <InitialsAvatar name={m.full_name} />
              <div className="min-w-0">
                <p className="truncate font-bold">{m.full_name || "Tanpa nama"}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                <ToneBadge tone={m.role === "admin" ? "info" : "muted"} className="mt-1.5">
                  {m.role === "admin" ? ROLE_LABEL.admin : ROLE_LABEL.petugas}
                </ToneBadge>
              </div>
              {m.user_id !== me.userId ? (
                <Button variant="ghost" size="icon" className="size-11 rounded-xl text-destructive" aria-label={`Cabut akses ${m.full_name}`} onClick={() => setRemoving(m)}>
                  <Trash2 />
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">Anda</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {(invitations.data ?? []).length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-base font-bold">Undangan menunggu pendaftaran</h2>
          <ul className="space-y-2">
            {(invitations.data ?? []).map((inv) => (
              <li key={inv.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{inv.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {ROLE_LABEL[inv.role]} · dibuat {formatDateTime(inv.created_at, me.tz)}
                  </p>
                </div>
                <Button variant="outline" className="h-11 rounded-xl" disabled={cancel.isPending} onClick={() => cancel.mutate(inv.id)}>
                  Batalkan
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <AlertDialog open={removing !== null} onOpenChange={(o) => (!o ? setRemoving(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cabut akses {removing?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Orang ini tidak lagi dapat melihat atau mengelola paket di {me.property.name}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (removing) remove.mutate(removing.user_id);
              }}
            >
              Cabut akses
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
