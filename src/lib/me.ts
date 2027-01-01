import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/lib/titipin";

export interface Me {
  userId: string;
  email: string;
  fullName: string;
  whatsapp: string;
  role: AppRole | null;
  membership: {
    id: string;
    status: "pending" | "approved" | "rejected";
    requestedRoom: string;
    roomNumber: string | null;
  } | null;
  property: { id: string; name: string; code: string; address: string; timezone: string; isDemo: boolean } | null;
}

const ROLE_ORDER: AppRole[] = ["admin", "petugas", "penghuni"];
const STATUS_ORDER = ["approved", "pending", "rejected"];

async function fetchMe(): Promise<Me> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) throw new Error("Sesi tidak ditemukan");

  const [profile, roles, memberships] = await Promise.all([
    supabase.from("profiles").select("full_name, email, whatsapp").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("property_memberships")
      .select(
        "id, status, requested_room, properties(id, name, code, address, timezone, is_demo), rooms(number)",
      )
      .eq("user_id", user.id),
  ]);
  if (profile.error) throw profile.error;
  if (roles.error) throw roles.error;
  if (memberships.error) throw memberships.error;

  const owned = new Set((roles.data ?? []).map((r) => r.role));
  const role = ROLE_ORDER.find((r) => owned.has(r)) ?? null;
  const sorted = [...(memberships.data ?? [])].sort(
    (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
  );
  const m = sorted[0];

  return {
    userId: user.id,
    email: profile.data?.email || user.email || "",
    fullName: profile.data?.full_name ?? "",
    whatsapp: profile.data?.whatsapp ?? "",
    role,
    membership: m
      ? { id: m.id, status: m.status, requestedRoom: m.requested_room, roomNumber: m.rooms?.number ?? null }
      : null,
    property: m?.properties
      ? {
          id: m.properties.id,
          name: m.properties.name,
          code: m.properties.code,
          address: m.properties.address,
          timezone: m.properties.timezone,
          isDemo: m.properties.is_demo,
        }
      : null,
  };
}

export const meQueryOptions = queryOptions({ queryKey: ["me"], queryFn: fetchMe, staleTime: 60_000 });
export const getMeQueryOptions = (userId: string) => queryOptions({ ...meQueryOptions, queryKey: ["me", userId] });

export function isStaff(me: Me): boolean {
  return me.membership?.status === "approved" && (me.role === "admin" || me.role === "petugas");
}

export function isAdmin(me: Me): boolean {
  return me.membership?.status === "approved" && me.role === "admin";
}

/** Pengguna aktif beserta properti yang sudah disetujui. Hanya dipakai di dalam halaman aplikasi. */
export function useMe() {
  const { me } = useRouteContext({ from: "/_authenticated" });
  const { data } = useSuspenseQuery(getMeQueryOptions(me.userId));
  const property = data.property;
  if (!property) throw new Error("Akun belum terhubung dengan tempat tinggal");
  return { ...data, property, tz: property.timezone, staff: isStaff(data), admin: isAdmin(data) };
}
