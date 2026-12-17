import { Link, createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthShell, Field } from "@/components/app/auth-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/lupa-password")({
  head: () => ({
    meta: [
      { title: "Lupa kata sandi — TitipIn" },
      { name: "description", content: "Minta tautan untuk mengatur ulang kata sandi akun TitipIn Anda." },
      { property: "og:title", content: "Lupa kata sandi — TitipIn" },
      { property: "og:description", content: "Minta tautan untuk mengatur ulang kata sandi akun TitipIn Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError("Format email tidak valid");
      return;
    }
    setBusy(true);
    setError("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (resetError) {
      setError(friendlyError(resetError));
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell title="Lupa kata sandi" description="Kami akan mengirim tautan untuk membuat kata sandi baru.">
      {sent ? (
        <div className="rounded-2xl border bg-card p-5 text-sm">
          <p>
            Jika <span className="font-bold break-all">{email.trim()}</span> terdaftar, tautan atur ulang kata sandi sudah
            dikirim. Periksa kotak masuk dan folder spam Anda.
          </p>
          <Button asChild className="mt-5 h-11 w-full rounded-xl">
            <Link to="/auth">Kembali ke halaman masuk</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit} noValidate>
          <Field id="email" label="Email" type="email" autoComplete="email" value={email} error={error || undefined} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            Kirim tautan
          </Button>
          <p className="text-center text-sm">
            <Link to="/auth" className="font-semibold text-primary hover:underline">
              Kembali ke halaman masuk
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
