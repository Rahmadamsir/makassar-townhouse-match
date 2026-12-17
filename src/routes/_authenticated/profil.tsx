import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, LogOut } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { InitialsAvatar, PageHeader, ToneBadge } from "@/components/app/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSignOut } from "@/hooks/use-sign-out";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { meQueryOptions, useMe } from "@/lib/me";
import { getStoredTheme, setTheme } from "@/lib/theme";
import { ROLE_LABEL, friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/_authenticated/profil")({
  head: () => pageHead("Profil", "Kelola data diri, tampilan, dan kata sandi akun Anda."),
  component: ProfilePage,
});

const card = "rounded-2xl border bg-card p-4 shadow-card sm:p-5";

function ProfilePage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const [fullName, setFullName] = useState(me.fullName);
  const [whatsapp, setWhatsapp] = useState(me.whatsapp);
  const [profileError, setProfileError] = useState("");
  const [dark, setDark] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [propertyName, setPropertyName] = useState(me.property.name);
  const [address, setAddress] = useState(me.property.address);

  useEffect(() => setDark(getStoredTheme() === "dark"), []);

  const saveProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName.trim(), whatsapp: whatsapp.replace(/[\s-]/g, "") })
        .eq("id", me.userId);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Profil diperbarui");
      await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const savePassword = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Kata sandi diperbarui");
      setPassword("");
      setConfirm("");
    },
    onError: (error) => setPasswordError(friendlyError(error)),
  });

  const saveProperty = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("properties")
        .update({ name: propertyName.trim(), address: address.trim() })
        .eq("id", me.property.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Data tempat tinggal diperbarui");
      await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const submitProfile = (event: FormEvent) => {
    event.preventDefault();
    const wa = whatsapp.replace(/[\s-]/g, "");
    if (fullName.trim().length < 3 || fullName.trim().length > 100) return setProfileError("Nama lengkap harus 3 sampai 100 karakter");
    if (wa && !/^(\+62|62|0)8\d{7,12}$/.test(wa)) return setProfileError("Nomor WhatsApp tidak valid, contoh 081234567890");
    setProfileError("");
    saveProfile.mutate();
  };

  const submitPassword = (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return setPasswordError("Kata sandi minimal 8 karakter");
    if (password !== confirm) return setPasswordError("Konfirmasi kata sandi tidak sama");
    setPasswordError("");
    savePassword.mutate();
  };

  const submitProperty = (event: FormEvent) => {
    event.preventDefault();
    if (propertyName.trim().length < 3 || propertyName.trim().length > 80) {
      toast.error("Nama tempat tinggal harus 3 sampai 80 karakter");
      return;
    }
    saveProperty.mutate();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title="Profil" />

      <section className={`${card} grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4`}>
        <InitialsAvatar name={me.fullName} className="size-16 text-xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold">{me.fullName || "Tanpa nama"}</p>
          <p className="truncate text-sm text-muted-foreground">{me.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <ToneBadge tone="info">{me.role ? ROLE_LABEL[me.role] : "Pengguna"}</ToneBadge>
            {me.membership?.roomNumber ? <ToneBadge tone="muted">Kamar {me.membership.roomNumber}</ToneBadge> : null}
          </div>
        </div>
      </section>

      <form onSubmit={submitProfile} noValidate className={`${card} space-y-4`}>
        <h2 className="text-base font-bold">Data diri</h2>
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Nama lengkap</Label>
          <Input id="fullName" className="h-11 rounded-xl" maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="whatsapp">Nomor WhatsApp</Label>
          <Input id="whatsapp" type="tel" className="h-11 rounded-xl" maxLength={20} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        </div>
        {profileError ? <p role="alert" className="text-sm font-medium text-destructive">{profileError}</p> : null}
        <Button type="submit" className="h-11 rounded-xl" disabled={saveProfile.isPending}>
          {saveProfile.isPending ? <Loader2 className="animate-spin" /> : null} Simpan perubahan
        </Button>
      </form>

      <section className={card}>
        <h2 className="text-base font-bold">Tempat tinggal</h2>
        {me.admin ? (
          <form onSubmit={submitProperty} noValidate className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="propertyName">Nama tempat tinggal</Label>
              <Input id="propertyName" className="h-11 rounded-xl" maxLength={80} value={propertyName} onChange={(e) => setPropertyName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Alamat</Label>
              <Input id="address" className="h-11 rounded-xl" maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <p className="text-sm text-muted-foreground">
              Kode pendaftaran penghuni: <span className="font-mono font-bold text-foreground">{me.property.code}</span> · Zona waktu {me.tz}
            </p>
            <Button type="submit" variant="secondary" className="h-11 rounded-xl" disabled={saveProperty.isPending}>
              {saveProperty.isPending ? <Loader2 className="animate-spin" /> : null} Simpan tempat tinggal
            </Button>
          </form>
        ) : (
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Nama</dt>
              <dd className="text-right font-semibold">{me.property.name}</dd>
            </div>
            {me.property.address ? (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Alamat</dt>
                <dd className="text-right font-semibold">{me.property.address}</dd>
              </div>
            ) : null}
          </dl>
        )}
      </section>

      <section className={`${card} flex items-center justify-between gap-3`}>
        <div>
          <Label htmlFor="dark-mode" className="text-base font-bold">Mode gelap</Label>
          <p className="text-sm text-muted-foreground">Tampilan lebih nyaman di tempat redup.</p>
        </div>
        <Switch
          id="dark-mode"
          checked={dark}
          onCheckedChange={(v) => {
            setDark(v);
            setTheme(v ? "dark" : "light");
          }}
        />
      </section>

      {me.property.isDemo ? null : (
        <form onSubmit={submitPassword} noValidate className={`${card} space-y-4`}>
          <h2 className="text-base font-bold">Ubah kata sandi</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">Kata sandi baru</Label>
              <Input id="new-password" type="password" autoComplete="new-password" className="h-11 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Konfirmasi kata sandi</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" className="h-11 rounded-xl" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </div>
          {passwordError ? <p role="alert" className="text-sm font-medium text-destructive">{passwordError}</p> : null}
          <Button type="submit" variant="secondary" className="h-11 rounded-xl" disabled={savePassword.isPending}>
            {savePassword.isPending ? <Loader2 className="animate-spin" /> : null} Perbarui kata sandi
          </Button>
        </form>
      )}

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="h-12 w-full rounded-xl text-destructive">
            <LogOut /> Keluar
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari TitipIn?</AlertDialogTitle>
            <AlertDialogDescription>Anda perlu masuk kembali untuk melihat paket.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => void signOut()}>Keluar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
