import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

type Role = "admin" | "petugas" | "penghuni";
type Tables = Database["public"]["Tables"];

const PROPERTY_ID = "00000000-0000-4000-8000-000000000001";
const DOMAIN = "demo.titipin.example";

const ADMIN = { email: `admin@${DOMAIN}`, name: "Hendra Saputra", role: "admin" as Role };
const STAFF = ["Rahma Wulandari", "Dedi Kurniawan", "Sitti Aisyah"].map((name, i) => ({
  email: `petugas${i + 1}@${DOMAIN}`,
  name,
  role: "petugas" as Role,
}));
const RESIDENT_NAMES = [
  "Andi Pratama", "Nurul Hidayah", "Muhammad Fikri", "Putri Ramadhani", "Rizky Maulana",
  "Aulia Rahman", "Fitriani Syam", "Bayu Setiawan", "Dewi Lestari", "Irfan Hakim",
  "Sri Wahyuni", "Arif Budiman", "Melati Kusuma", "Yusuf Mansur", "Indah Permata",
  "Agus Salim", "Nadia Safitri", "Reza Mahendra", "Wulan Sari", "Fajar Nugraha",
];
const RESIDENTS = RESIDENT_NAMES.map((name, i) => ({
  email: `penghuni${String(i + 1).padStart(2, "0")}@${DOMAIN}`,
  name,
  role: "penghuni" as Role,
  room: `${i < 10 ? "A" : "B"}-${String((i % 10) + 1).padStart(2, "0")}`,
}));

const LOGIN_EMAIL: Record<Role, string> = {
  admin: ADMIN.email,
  petugas: `petugas1@${DOMAIN}`,
  penghuni: `penghuni01@${DOMAIN}`,
};

const COURIERS = ["JNE", "J&T Express", "SiCepat", "AnterAja", "Shopee Express", "Ninja Xpress", "Pos Indonesia", "GrabExpress", "GoSend"];
const PREFIX = ["JNE", "JT", "SCP", "AA", "SPX", "NJV", "POS", "GRB", "GSD"];
const TYPES = ["Pakaian", "Elektronik", "Dokumen", "Makanan & Minuman", "Kosmetik", "Buku", "Aksesori"];
const SIZES = ["kecil", "kecil", "sedang", "kecil", "sedang", "besar"] as const;
const SHELVES_BY_SIZE = { kecil: ["A1", "A2"], sedang: ["B2", "C1"], besar: ["C2", "D1"] } as const;
const WAITING_HOURS = [1, 2, 3, 5, 7, 20, 26, 30, 45, 50, 70, 80, 95, 100, 120, 140];

function pick<T>(list: readonly T[], i: number): T {
  const value = list[i % list.length];
  if (value === undefined) throw new Error("Daftar demo kosong");
  return value;
}

async function ensureUser(email: string, name: string, index: number): Promise<string> {
  const created = await supabaseAdmin.auth.admin.createUser({
    email,
    email_confirm: true,
    password: `${crypto.randomUUID()}Aa1!`,
    user_metadata: { full_name: name, whatsapp: `0812-0000-${String(1000 + index)}` },
  });
  if (created.data.user) return created.data.user.id;
  const existing = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing.data) return existing.data.id;
  throw new Error("Gagal menyiapkan akun demo");
}

async function provision() {
  const accounts = [ADMIN, ...STAFF, ...RESIDENTS];
  const ids = new Map<string, string>();
  for (let i = 0; i < accounts.length; i += 6) {
    const chunk = accounts.slice(i, i + 6);
    const result = await Promise.all(chunk.map((a, j) => ensureUser(a.email, a.name, i + j)));
    chunk.forEach((a, j) => ids.set(a.email, result[j] ?? ""));
  }
  const idOf = (email: string) => {
    const id = ids.get(email);
    if (!id) throw new Error("Akun demo tidak ditemukan");
    return id;
  };

  const rooms = await supabaseAdmin
    .from("rooms")
    .upsert(RESIDENTS.map((r) => ({ property_id: PROPERTY_ID, number: r.room })), { onConflict: "property_id,number" })
    .select("id, number");
  if (rooms.error) throw rooms.error;
  const roomId = new Map(rooms.data.map((r) => [r.number, r.id]));

  const now = new Date().toISOString();
  const memberships = await supabaseAdmin.from("property_memberships").upsert(
    [
      ...[ADMIN, ...STAFF].map((a) => ({ user_id: idOf(a.email), property_id: PROPERTY_ID, requested_room: "", room_id: null, status: "approved" as const, decided_at: now })),
      ...RESIDENTS.map((r) => ({
        user_id: idOf(r.email),
        property_id: PROPERTY_ID,
        status: "approved" as const,
        decided_at: now,
        requested_room: r.room,
        room_id: roomId.get(r.room) ?? null,
      })),
    ],
    { onConflict: "user_id,property_id" },
  );
  if (memberships.error) throw memberships.error;

  const roles = await supabaseAdmin
    .from("user_roles")
    .upsert(accounts.map((a) => ({ user_id: idOf(a.email), role: a.role })), { onConflict: "user_id,role" });
  if (roles.error) throw roles.error;

  const existing = await supabaseAdmin.from("packages").select("id", { count: "exact", head: true }).eq("property_id", PROPERTY_ID);
  if ((existing.count ?? 0) === 0) {
    const shelves = await supabaseAdmin.from("storage_shelves").select("id, code, name").eq("property_id", PROPERTY_ID);
    if (shelves.error) throw shelves.error;
    const shelfOf = new Map(shelves.data.map((s) => [s.code, s]));

    const packages: Tables["packages"]["Insert"][] = [];
    const events: Tables["package_events"]["Insert"][] = [];
    const notifications: Tables["notifications"]["Insert"][] = [];
    const logs: Tables["activity_logs"]["Insert"][] = [];
    const hour = 3600 * 1000;
    const base = Date.now();

    for (let i = 0; i < 40; i++) {
      const id = crypto.randomUUID();
      const resident = i % 4 === 0 ? pick(RESIDENTS, 0) : pick(RESIDENTS, i);
      const staff = pick(STAFF, i);
      const courier = pick(COURIERS, i);
      const tracking = `${pick(PREFIX, i)}${String(100200300 + i * 7919)}`;
      const size = pick(SIZES, i);
      const shelf = shelfOf.get(pick(SHELVES_BY_SIZE[size], Math.floor(i / 2)));
      if (!shelf) throw new Error("Rak demo tidak ditemukan");
      const waiting = i < 16;
      const collected = i >= 16 && i < 36;
      const problem = i === 36 || i === 37;
      const receivedMs = waiting
        ? base - pick(WAITING_HOURS, i) * hour
        : collected
          ? base - (48 + (i - 16) * 33) * hour
          : base - (60 + (i - 36) * 40) * hour;
      const received = new Date(receivedMs).toISOString();
      const stored = new Date(receivedMs + 3 * 60 * 1000).toISOString();
      const closedMs = collected ? receivedMs + (3 + ((i * 7) % 40)) * hour : receivedMs + 30 * hour;
      const closed = new Date(Math.min(closedMs, base - 10 * 60 * 1000)).toISOString();
      const status = waiting ? "menunggu_pengambilan" : collected ? "sudah_diambil" : problem ? "bermasalah" : "dikembalikan";
      const ref = `${courier} ${tracking}`;

      packages.push({
        id,
        property_id: PROPERTY_ID,
        tracking_number: tracking,
        courier,
        recipient_id: idOf(resident.email),
        room_id: roomId.get(resident.room) ?? null,
        package_type: pick(TYPES, i),
        size,
        condition: problem ? (i === 36 ? "kemasan_terbuka" : "perlu_pemeriksaan") : i % 11 === 5 ? "rusak_ringan" : "baik",
        shelf_id: shelf.id,
        notes: problem ? "Kemasan perlu dicek bersama penghuni." : "",
        status,
        received_at: received,
        received_by: idOf(staff.email),
        received_by_name: staff.name,
        collected_at: collected ? closed : null,
        created_at: received,
      });
      events.push(
        { package_id: id, event_type: "diterima", title: "Paket diterima", description: `Diterima oleh ${staff.name}`, actor_id: idOf(staff.email), sort_order: 1, occurred_at: received },
        { package_id: id, event_type: "disimpan", title: "Paket disimpan", description: `Disimpan di rak ${shelf.code} (${shelf.name})`, actor_id: idOf(staff.email), sort_order: 2, occurred_at: stored },
        { package_id: id, event_type: "notifikasi", title: "Penghuni diberi notifikasi", description: "Notifikasi dikirim di dalam aplikasi", actor_id: idOf(staff.email), sort_order: 3, occurred_at: stored },
      );
      logs.push({ property_id: PROPERTY_ID, actor_id: idOf(staff.email), actor_name: staff.name, action: "Mendaftarkan paket masuk", package_id: id, package_ref: ref, new_status: "menunggu_pengambilan", created_at: received });
      notifications.push({
        user_id: idOf(resident.email),
        type: "paket_baru",
        title: "Paket baru diterima",
        body: `Paket ${courier} (${tracking}) sudah tersimpan di rak ${shelf.code}.`,
        package_id: id,
        read_at: waiting && i < 6 ? null : stored,
        created_at: stored,
      });
      if (!waiting) {
        const title = collected ? "Paket telah diserahkan" : problem ? "Paket ditandai bermasalah" : "Paket dikembalikan ke ekspedisi";
        events.push({
          package_id: id,
          event_type: status,
          title,
          description: collected ? `Diserahkan kepada ${resident.name}` : problem ? "Kemasan perlu dicek bersama penghuni." : "Tidak diambil sampai batas waktu penyimpanan.",
          actor_id: idOf(staff.email),
          sort_order: 10,
          occurred_at: closed,
        });
        logs.push({ property_id: PROPERTY_ID, actor_id: idOf(staff.email), actor_name: staff.name, action: title, package_id: id, package_ref: ref, previous_status: "menunggu_pengambilan", new_status: status, created_at: closed });
      }
    }

    const p = await supabaseAdmin.from("packages").insert(packages);
    if (p.error) throw p.error;
    const e = await supabaseAdmin.from("package_events").insert(events);
    if (e.error) throw e.error;
    const n = await supabaseAdmin.from("notifications").insert(notifications);
    if (n.error) throw n.error;
    const l = await supabaseAdmin.from("activity_logs").insert(logs);
    if (l.error) throw l.error;
  }

  const done = await supabaseAdmin.from("properties").update({ demo_seeded_at: now }).eq("id", PROPERTY_ID);
  if (done.error) throw done.error;
}

export async function createDemoLogin(role: Role): Promise<{ ok: true; tokenHash: string } | { ok: false; error: string }> {
  try {
    const property = await supabaseAdmin.from("properties").select("demo_seeded_at, is_demo").eq("id", PROPERTY_ID).maybeSingle();
    if (property.error || !property.data?.is_demo) throw property.error ?? new Error("Properti demo tidak ditemukan");
    if (!property.data.demo_seeded_at) await provision();

    const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: LOGIN_EMAIL[role] });
    const tokenHash = link.data.properties?.hashed_token;
    if (link.error || !tokenHash) throw link.error ?? new Error("Token demo tidak tersedia");
    return { ok: true, tokenHash };
  } catch (error) {
    console.error("[demo]", error);
    return { ok: false, error: "Mode demo belum dapat dibuka. Silakan coba lagi sebentar lagi." };
  }
}
