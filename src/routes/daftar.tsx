import { Link, createFileRoute } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { AuthShell, Field } from "@/components/app/auth-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/daftar")({
  head: () => ({
    meta: [
      { title: "Daftar — TitipIn" },
      { name: "description", content: "Daftar sebagai penghuni dengan kode tempat tinggal dari pengelola Anda." },
      { property: "og:title", content: "Daftar — TitipIn" },
      { property: "og:description", content: "Daftar sebagai penghuni dengan kode tempat tinggal dari pengelola Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

const schema = z
  .object({
    fullName: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(100, "Nama terlalu panjang"),
    email: z.string().trim().email("Format email tidak valid").max(255),
    whatsapp: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .refine((v) => /^(\+62|62|0)8\d{7,12}$/.test(v), "Nomor WhatsApp tidak valid, contoh 081234567890"),
    password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72, "Kata sandi terlalu panjang"),
    confirm: z.string(),
    propertyCode: z.string().trim().min(3, "Kode tempat tinggal wajib diisi").max(30),
    room: z.string().trim().min(1, "Nomor kamar atau rumah wajib diisi").max(20),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Konfirmasi kata sandi tidak sama" });

type FormKey = "fullName" | "email" | "whatsapp" | "password" | "confirm" | "propertyCode" | "room";
const EMPTY: Record<FormKey, string> = { fullName: "", email: "", whatsapp: "", password: "", confirm: "", propertyCode: "", room: "" };

function RegisterPage() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const bind = (key: FormKey) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Partial<Record<FormKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FormKey | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const property = await supabase.rpc("check_property_code", { _code: parsed.data.propertyCode });
      if (property.error) throw property.error;
      if (!property.data) {
        setErrors({ propertyCode: "Kode tempat tinggal tidak ditemukan. Tanyakan kepada pengelola Anda." });
        return;
      }
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: {
            full_name: parsed.data.fullName,
            whatsapp: parsed.data.whatsapp,
            property_code: parsed.data.propertyCode.toUpperCase(),
            room_number: parsed.data.room,
          },
        },
      });
      if (error) throw error;
      setSentTo(parsed.data.email);
    } catch (error) {
      setFormError(friendlyError(error));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!sentTo) return;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    });
    if (error) toast.error(friendlyError(error));
    else toast.success("Email verifikasi dikirim ulang");
  };

  if (sentTo) {
    return (
      <AuthShell title="Verifikasi email Anda" description="Satu langkah lagi sebelum akun dapat digunakan.">
        <div className="rounded-2xl border bg-card p-5">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <MailCheck className="size-6" />
          </span>
          <p className="mt-4 text-sm">
            Kami mengirim tautan verifikasi ke <span className="font-bold break-all">{sentTo}</span>. Buka tautan itu, lalu
            masuk. Setelah itu administrator akan meninjau pendaftaran Anda.
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <Button asChild className="h-11 rounded-xl">
              <Link to="/auth">Ke halaman masuk</Link>
            </Button>
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => void resend()}>
              Kirim ulang email
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Daftar sebagai penghuni" description="Pendaftaran akan ditinjau administrator tempat tinggal Anda.">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <Field id="fullName" label="Nama lengkap" autoComplete="name" {...bind("fullName")} />
        <Field id="email" label="Email" type="email" autoComplete="email" {...bind("email")} />
        <Field id="whatsapp" label="Nomor WhatsApp" type="tel" autoComplete="tel" placeholder="081234567890" {...bind("whatsapp")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="password" label="Kata sandi" type="password" autoComplete="new-password" hint="Minimal 8 karakter" {...bind("password")} />
          <Field id="confirm" label="Konfirmasi kata sandi" type="password" autoComplete="new-password" {...bind("confirm")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="propertyCode" label="Kode tempat tinggal" className="uppercase" hint="Diberikan oleh pengelola" {...bind("propertyCode")} />
          <Field id="room" label="Nomor kamar atau rumah" {...bind("room")} />
        </div>
        {formError ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger-strong">
            {formError}
          </p>
        ) : null}
        <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          Daftar
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Sudah punya akun?{" "}
          <Link to="/auth" className="font-semibold text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
