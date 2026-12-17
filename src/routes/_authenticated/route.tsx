import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { Clock, LogOut } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/app-shell";
import { Logo } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useSignOut } from "@/hooks/use-sign-out";
import { supabase } from "@/integrations/supabase/client";
import { meQueryOptions, type Me } from "@/lib/me";
import { friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    let me = await context.queryClient.ensureQueryData(meQueryOptions);
    if (me.userId !== data.user.id) {
      context.queryClient.clear();
      me = await context.queryClient.fetchQuery(meQueryOptions);
    }
    return { me };
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <Skeleton className="h-12 w-48 rounded-xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
    </div>
  ),
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { data: me } = useSuspenseQuery(meQueryOptions);
  if (me.membership?.status === "approved" && me.property) {
    return (
      <AppShell>
        <Outlet />
      </AppShell>
    );
  }
  return <OnboardingGate me={me} />;
}

function OnboardingGate({ me }: { me: Me }) {
  const signOut = useSignOut();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [room, setRoom] = useState("");
  const pending = me.membership?.status === "pending";
  const rejected = me.membership?.status === "rejected";

  const join = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("join_property", { _code: code.trim(), _room: room.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Permintaan bergabung terkirim");
      await queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey });
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim() || !room.trim()) {
      toast.error("Isi kode tempat tinggal dan nomor kamar.");
      return;
    }
    join.mutate();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <Logo tagline />
        {pending ? (
          <div className="mt-8">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-warning-soft text-warning-strong">
              <Clock className="size-6" />
            </span>
            <h1 className="mt-4 text-xl font-extrabold">Menunggu persetujuan</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Pendaftaran Anda di <span className="font-semibold text-foreground">{me.property?.name}</span> untuk kamar{" "}
              <span className="font-semibold text-foreground">{me.membership?.requestedRoom || "-"}</span> sedang ditinjau
              administrator. Anda dapat memakai aplikasi setelah disetujui.
            </p>
            <Button
              className="mt-6 h-11 w-full rounded-xl"
              variant="outline"
              onClick={() => queryClient.invalidateQueries({ queryKey: meQueryOptions.queryKey })}
            >
              Periksa status
            </Button>
          </div>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={submit} noValidate>
            <div>
              <h1 className="text-xl font-extrabold">{rejected ? "Pendaftaran ditolak" : "Hubungkan tempat tinggal"}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {rejected
                  ? "Administrator menolak pendaftaran sebelumnya. Periksa kode dan nomor kamar, lalu ajukan kembali."
                  : "Akun Anda belum terhubung dengan tempat tinggal. Masukkan kode dari pengelola."}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="join-code">Kode tempat tinggal</Label>
              <Input id="join-code" className="h-11 rounded-xl uppercase" value={code} maxLength={30} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="join-room">Nomor kamar atau rumah</Label>
              <Input id="join-room" className="h-11 rounded-xl" value={room} maxLength={20} onChange={(e) => setRoom(e.target.value)} />
            </div>
            <Button type="submit" className="h-11 w-full rounded-xl" disabled={join.isPending}>
              {join.isPending ? "Mengirim..." : "Ajukan bergabung"}
            </Button>
          </form>
        )}
        <Button variant="ghost" className="mt-3 h-11 w-full rounded-xl text-muted-foreground" onClick={() => void signOut()}>
          <LogOut /> Keluar
        </Button>
      </div>
    </div>
  );
}
