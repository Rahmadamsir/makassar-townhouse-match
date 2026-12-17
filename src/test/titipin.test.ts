import { describe, expect, it } from "vitest";

import { canStore, shelfState, zonedDayRange } from "@/lib/titipin";

const shelf = { is_active: true, max_capacity: 10, current_count: 0, supported_sizes: ["kecil", "sedang"] as const };

describe("aturan rak", () => {
  it("hijau saat tersedia, oranye saat hampir penuh, merah saat penuh, abu-abu saat nonaktif", () => {
    expect(shelfState({ ...shelf, supported_sizes: [...shelf.supported_sizes], current_count: 3 })).toBe("available");
    expect(shelfState({ ...shelf, supported_sizes: [...shelf.supported_sizes], current_count: 8 })).toBe("almost");
    expect(shelfState({ ...shelf, supported_sizes: [...shelf.supported_sizes], current_count: 10 })).toBe("full");
    expect(shelfState({ ...shelf, supported_sizes: [...shelf.supported_sizes], is_active: false })).toBe("inactive");
  });

  it("hanya menerima paket bila rak aktif, ukurannya didukung, dan masih ada tempat", () => {
    const base = { ...shelf, supported_sizes: [...shelf.supported_sizes] };
    expect(canStore(base, "kecil")).toBe(true);
    expect(canStore(base, "besar")).toBe(false);
    expect(canStore({ ...base, current_count: 10 }, "kecil")).toBe(false);
    expect(canStore({ ...base, is_active: false }, "kecil")).toBe(false);
  });
});

describe("zona waktu properti", () => {
  it("satu hari di Asia/Makassar dimulai pukul 16.00 UTC hari sebelumnya", () => {
    expect(zonedDayRange("2026-12-17", "Asia/Makassar")).toEqual({
      start: "2026-12-16T16:00:00.000Z",
      end: "2026-12-17T16:00:00.000Z",
    });
  });
});
