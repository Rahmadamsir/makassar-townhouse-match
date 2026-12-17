import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { createDemoLogin } from "./demo.server";

/** Akses publik ke properti demo saja: mengembalikan token masuk sekali pakai untuk akun fiktif. */
export const enterDemo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ role: z.enum(["admin", "petugas", "penghuni"]) }).parse(d))
  .handler(async ({ data }) => createDemoLogin(data.role));
