import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { getMeQueryOptions, type Me } from "@/lib/me";

describe("pergantian akun", () => {
  it("tidak memakai profil admin yang tersimpan untuk akun penghuni", async () => {
    const client = new QueryClient();
    const admin: Me = { userId: "admin", email: "", fullName: "Admin", whatsapp: "", role: "admin", membership: null, property: null };
    const resident: Me = { ...admin, userId: "penghuni", fullName: "Penghuni", role: "penghuni" };
    client.setQueryData(getMeQueryOptions(admin.userId).queryKey, admin);
    const current = await client.ensureQueryData({ ...getMeQueryOptions(resident.userId), queryFn: async () => resident });
    expect(current.role).toBe("penghuni");
    expect(current.userId).toBe("penghuni");
    expect(client.getQueryData(getMeQueryOptions(admin.userId).queryKey)).toEqual(admin);
    client.clear();
  });
});