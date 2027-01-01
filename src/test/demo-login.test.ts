import { beforeEach, describe, expect, it, vi } from "vitest";

const { state, admin } = vi.hoisted(() => {
  const state = { demo: true, memberships: [] as Array<Record<string, unknown>>, writes: [] as string[] };
  const admin = {
    auth: { admin: {
      createUser: vi.fn(async ({ email }: { email: string }) => ({ data: { user: { id: email } }, error: null })),
      generateLink: vi.fn(async () => ({ data: { properties: { hashed_token: "demo-test-token" } }, error: null })),
    } },
    from: vi.fn((table: string) => {
      const result = { data: [] as unknown[], error: null, count: 0 };
      const query = {
        ...result,
        select: vi.fn(() => query),
        eq: vi.fn(() => query),
        maybeSingle: vi.fn(async () => ({ data: { is_demo: state.demo, demo_seeded_at: null }, error: null })),
        upsert: vi.fn((rows: Array<Record<string, unknown>>) => {
          state.writes.push(table);
          if (table === "property_memberships") state.memberships = rows;
          if (table === "rooms") query.data = rows.map((r) => ({ id: r["number"], number: r["number"] }));
          return query;
        }),
        insert: vi.fn(async () => { state.writes.push(table); return { error: null }; }),
        update: vi.fn(() => { state.writes.push(table); return query; }),
      };
      if (table === "storage_shelves") query.data = ["A1", "A2", "B2", "C1", "C2", "D1"].map((code) => ({ id: code, code, name: code }));
      return query;
    }),
  };
  return { state, admin };
});

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: admin }));
import { createDemoLogin } from "@/lib/demo.server";

describe("akses akun demo", () => {
  beforeEach(() => { state.demo = true; state.memberships = []; state.writes = []; vi.clearAllMocks(); });

  it("mengaktifkan admin, petugas, dan penghuni tanpa persetujuan, tanpa kamar NULL yang melanggar aturan", async () => {
    expect(await createDemoLogin("admin")).toEqual({ ok: true, tokenHash: "demo-test-token" });
    expect(state.memberships).toHaveLength(24);
    expect(state.memberships.every((m) => m["status"] === "approved" && typeof m["requested_room"] === "string")).toBe(true);
    const staff = state.memberships.filter((m) => !String(m["user_id"]).startsWith("penghuni"));
    expect(staff).toHaveLength(4);
    expect(staff.every((m) => m["requested_room"] === "" && m["room_id"] === null)).toBe(true);
    expect(state.memberships.filter((m) => String(m["user_id"]).startsWith("penghuni")).every((m) => m["room_id"] && m["requested_room"])).toBe(true);
  });

  it("tidak membuat akun atau data demo pada properti asli", async () => {
    state.demo = false;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await createDemoLogin("admin")).ok).toBe(false);
      expect(state.writes).toEqual([]);
      expect(admin.auth.admin.createUser).not.toHaveBeenCalled();
      expect(admin.auth.admin.generateLink).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});