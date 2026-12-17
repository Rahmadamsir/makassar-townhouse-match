import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Check, Search, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorState, InitialsAvatar, ListSkeleton, PageHeader, ToneBadge } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { membersQuery, type Member } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { isStaff, useMe } from "@/lib/me";
import { formatDateTime, friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/_authenticated/penghuni")({
  beforeLoad: ({ context }) => {
    if (!isStaff(context.me)) throw redirect({ to: "/beranda" });
  },
  head: () => pageHead("Data Penghuni", "Daftar penghuni dan pendaftaran yang menunggu persetujuan."),
  component: ResidentsPage,
});

function ResidentsPage() {
  const me = useMe();
  const members = useQuery(membersQuery(me.property.id));
  const [term, setTerm] = useState("");

  const residents = (members.data ?? []).filter((m) => m.role === "penghuni");
  const match = (m: Member) =>
    !term.trim() || `${m.full_name} ${m.email} ${m.room_number ?? ""} ${m.requested_room}`.toLowerCase().includes(term.trim().toLowerCase());
  const pending = residents.filter((m) => m.status === "pending" && match(m));
  const active = residents.filter((m) => m.status === "approved" && match(m));
  const rejected = residents.filter((m) => m.status === "rejected" && match(m));

  return (
    <div>
      <PageHeader
        title="Data Penghuni"
        description={`Kode pendaftaran penghuni: ${me.property.code}`}
      />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Cari penghuni" placeholder="Cari nama, email, atau nomor kamar" className="h-11 rounded-xl bg-card pl-10" value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>

      {members.isPending ? (
        <ListSkeleton />
      ) : members.isError ? (
        <ErrorState onRetry={() => void members.refetch()} />
      ) : (
        <Tabs defaultValue={pending.length > 0 ? "pending" : "active"}>
          <TabsList className="h-11 w-full rounded-xl sm:w-auto">
            <TabsTrigger value="pending" className="h-9 flex-1 rounded-lg">Menunggu ({pending.length})</TabsTrigger>
            <TabsTrigger value="active" className="h-9 flex-1 rounded-lg">Aktif ({active.length})</TabsTrigger>
            <TabsTrigger value="rejected" className="h-9 flex-1 rounded-lg">Ditolak ({rejected.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="pending" className="mt-4">
            {pending.length === 0 ? (
              <EmptyState title="Tidak ada pendaftaran baru" description="Pendaftaran penghuni yang menunggu persetujuan akan muncul di sini." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {pending.map((m) => (
                  <PendingCard key={m.membership_id} member={m} canDecide={me.admin} tz={me.tz} propertyId={me.property.id} />
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="active" className="mt-4">
            {active.length === 0 ? (
              <EmptyState title="Belum ada penghuni aktif" description="Penghuni yang sudah disetujui akan muncul di sini." />
            ) : (
              <MemberGrid members={active} />
            )}
          </TabsContent>
          <TabsContent value="rejected" className="mt-4">
            {rejected.length === 0 ? (
              <EmptyState title="Tidak ada pendaftaran ditolak" description="Pendaftaran yang ditolak akan tercatat di sini." />
            ) : (
              <MemberGrid members={rejected} />
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function MemberGrid({ members }: { members: Member[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((m) => (
        <li key={m.membership_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
          <InitialsAvatar name={m.full_name} />
          <div className="min-w-0">
            <p className="truncate font-bold">{m.full_name || "Tanpa nama"}</p>
            <p className="truncate text-xs text-muted-foreground">{m.email}</p>
            <p className="truncate text-xs text-muted-foreground">{m.whatsapp || "WhatsApp belum diisi"}</p>
          </div>
          <ToneBadge tone={m.status === "approved" ? "info" : "muted"}>Kamar {m.room_number ?? (m.requested_room || "-")}</ToneBadge>
        </li>
      ))}
    </ul>
  );
}

function PendingCard({ member, canDecide, tz, propertyId }: { member: Member; canDecide: boolean; tz: string; propertyId: string }) {
  const queryClient = useQueryClient();
  const [room, setRoom] = useState(member.requested_room);
  const decide = useMutation({
    mutationFn: async (approve: boolean) => {
      const { error } = await supabase.rpc("decide_membership", { _membership_id: member.membership_id, _approve: approve, _room: room.trim() });
      if (error) throw error;
      return approve;
    },
    onSuccess: async (approve) => {
      toast.success(approve ? `${member.full_name} disetujui` : `Pendaftaran ${member.full_name} ditolak`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: membersQuery(propertyId).queryKey }),
        queryClient.invalidateQueries({ queryKey: ["stats"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
    },
    onError: (error) => toast.error(friendlyError(error)),
  });
  const inputId = `room-${member.membership_id}`;

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-card">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <InitialsAvatar name={member.full_name} />
        <div className="min-w-0">
          <p className="truncate font-bold">{member.full_name || "Tanpa nama"}</p>
          <p className="truncate text-xs text-muted-foreground">{member.email}</p>
          <p className="truncate text-xs text-muted-foreground">
            {member.whatsapp || "WhatsApp belum diisi"} · Daftar {formatDateTime(member.created_at, tz)}
          </p>
        </div>
      </div>
      {canDecide ? (
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={inputId}>Nomor kamar</Label>
            <Input id={inputId} className="h-11 rounded-xl" maxLength={20} value={room} onChange={(e) => setRoom(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-xl" disabled={decide.isPending} onClick={() => decide.mutate(false)}>
              <X /> Tolak
            </Button>
            <Button className="h-11 rounded-xl" disabled={decide.isPending || !room.trim()} onClick={() => decide.mutate(true)}>
              <Check /> Setujui
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          Kamar diminta: <span className="font-semibold text-foreground">{member.requested_room || "-"}</span>. Menunggu persetujuan administrator.
        </p>
      )}
    </div>
  );
}
