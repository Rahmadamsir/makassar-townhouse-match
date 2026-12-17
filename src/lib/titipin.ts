import type { Database } from "@/integrations/supabase/types";

export type PackageStatus = Database["public"]["Enums"]["package_status"];
export type PackageSize = Database["public"]["Enums"]["package_size"];
export type PackageCondition = Database["public"]["Enums"]["package_condition"];
export type AppRole = Database["public"]["Enums"]["app_role"];
export type Tone = "info" | "warning" | "success" | "danger" | "muted";

export const DEFAULT_TZ = "Asia/Makassar";

export const COURIERS = [
  "JNE",
  "J&T Express",
  "SiCepat",
  "AnterAja",
  "Shopee Express",
  "Ninja Xpress",
  "Pos Indonesia",
  "GrabExpress",
  "GoSend",
  "Lainnya",
] as const;

export const PACKAGE_TYPES = [
  "Pakaian",
  "Elektronik",
  "Dokumen",
  "Makanan & Minuman",
  "Kosmetik",
  "Buku",
  "Aksesori",
  "Lainnya",
] as const;

export const PACKAGE_STATUSES: PackageStatus[] = [
  "diterima",
  "menunggu_pengambilan",
  "sudah_diambil",
  "bermasalah",
  "dikembalikan",
];

export const STATUS_META: Record<PackageStatus, { label: string; tone: Tone }> = {
  diterima: { label: "Diterima", tone: "info" },
  menunggu_pengambilan: { label: "Menunggu Pengambilan", tone: "warning" },
  sudah_diambil: { label: "Sudah Diambil", tone: "success" },
  bermasalah: { label: "Bermasalah", tone: "danger" },
  dikembalikan: { label: "Dikembalikan", tone: "muted" },
};

export const SIZES: PackageSize[] = ["kecil", "sedang", "besar"];
export const SIZE_LABEL: Record<PackageSize, string> = { kecil: "Kecil", sedang: "Sedang", besar: "Besar" };

export const CONDITIONS: PackageCondition[] = ["baik", "rusak_ringan", "kemasan_terbuka", "perlu_pemeriksaan"];
export const CONDITION_LABEL: Record<PackageCondition, string> = {
  baik: "Baik",
  rusak_ringan: "Rusak ringan",
  kemasan_terbuka: "Kemasan terbuka",
  perlu_pemeriksaan: "Perlu pemeriksaan",
};

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Administrator",
  petugas: "Petugas",
  penghuni: "Penghuni",
};

export const TONE_CLASS: Record<Tone, string> = {
  info: "bg-info-soft text-info-strong",
  warning: "bg-warning-soft text-warning-strong",
  success: "bg-success-soft text-success-strong",
  danger: "bg-danger-soft text-danger-strong",
  muted: "bg-muted text-muted-foreground",
};

export function formatDateTime(iso: string | null | undefined, tz: string = DEFAULT_TZ): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: tz,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export function formatDay(iso: string, tz: string = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(
    new Date(iso),
  );
}

export function formatRelative(iso: string, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return `${Math.floor(days / 30)} bulan lalu`;
}

export function greeting(tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(now),
  );
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + second).toUpperCase() || "?";
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

function tzOffsetMs(at: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Awal dan akhir (eksklusif) satu hari kalender "YYYY-MM-DD" di zona waktu properti, sebagai ISO UTC. */
export function zonedDayRange(day: string, tz: string = DEFAULT_TZ): { start: string; end: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const guess = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const start = new Date(guess - tzOffsetMs(new Date(guess), tz));
  const nextGuess = guess + 24 * 3600 * 1000;
  const end = new Date(nextGuess - tzOffsetMs(new Date(nextGuess), tz));
  return { start: start.toISOString(), end: end.toISOString() };
}

export interface ShelfLike {
  is_active: boolean;
  max_capacity: number;
  current_count: number;
  supported_sizes: PackageSize[];
}

export type ShelfState = "inactive" | "full" | "almost" | "available";

/** Hijau: tersedia, oranye: hampir penuh (terisi 80% atau lebih), merah: penuh, abu-abu: nonaktif. */
export function shelfState(shelf: ShelfLike): ShelfState {
  if (!shelf.is_active) return "inactive";
  if (shelf.current_count >= shelf.max_capacity) return "full";
  if (shelf.current_count / shelf.max_capacity >= 0.8) return "almost";
  return "available";
}

export const SHELF_STATE_META: Record<ShelfState, { label: string; tone: Tone; bar: string }> = {
  available: { label: "Tersedia", tone: "success", bar: "bg-success" },
  almost: { label: "Hampir penuh", tone: "warning", bar: "bg-warning" },
  full: { label: "Penuh", tone: "danger", bar: "bg-destructive" },
  inactive: { label: "Nonaktif", tone: "muted", bar: "bg-muted-foreground/40" },
};

/** Rak boleh dipilih bila aktif, mendukung ukuran paket, dan masih ada tempat. */
export function canStore(shelf: ShelfLike, size: PackageSize): boolean {
  return shelf.is_active && shelf.supported_sizes.includes(size) && shelf.current_count < shelf.max_capacity;
}

const AUTH_MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "Email atau kata sandi salah."],
  [/email not confirmed/i, "Email belum diverifikasi. Buka tautan verifikasi yang kami kirim ke email Anda."],
  [/already registered|already been registered/i, "Email ini sudah terdaftar. Silakan masuk."],
  [/pwned|weak|known to be/i, "Kata sandi ini terlalu mudah ditebak atau pernah bocor. Gunakan kata sandi lain."],
  [/password should be/i, "Kata sandi minimal 8 karakter."],
  [/rate limit|too many/i, "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi."],
  [/failed to fetch|network/i, "Koneksi internet terputus. Periksa jaringan Anda lalu coba lagi."],
  [/same password|different from the old/i, "Kata sandi baru harus berbeda dari kata sandi lama."],
  [/expired|invalid.*token|otp/i, "Tautan sudah tidak berlaku. Minta tautan baru."],
];

/** Pesan yang aman ditampilkan: pesan aturan dari server (P0001) atau terjemahan galat umum. */
export function friendlyError(error: unknown): string {
  const message =
    error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : "";
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (code === "P0001" && message) return message;
  if (code === "23505") return "Data yang sama sudah ada.";
  for (const [pattern, text] of AUTH_MESSAGES) {
    if (pattern.test(message)) return text;
  }
  return "Terjadi kesalahan. Silakan coba lagi.";
}

/** Tanggal hari ini "YYYY-MM-DD" di zona waktu properti. */
export function todayInTz(tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
