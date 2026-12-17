import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthShell, Field } from "@/components/app/auth-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Atur ulang kata sandi — TitipIn" },
      { name: "description", content: "Buat kata sandi baru untuk akun TitipIn Anda." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Atur ulang kata sandi — TitipIn" },
      { property: "og:description", content: "Buat kata sandi baru untuk akun TitipIn Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setState(data.session ? "ready" : "invalid"));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return setErrors({ password: "Kata sandi minimal 8 karakter" });
    if (password !== confirm) return setErrors({ confirm: "Konfirmasi kata sandi tidak sama" });
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setErrors({ form: friendlyError(error) });
    toast.success("Kata sandi berhasil diperbarui");
    await navigate({ to: "/beranda" });
  };

  return (
    <AuthShell title="Atur ulang kata sandi" description="Buat kata sandi baru untuk akun Anda.">
      {state === "checking" ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : state === "invalid" ? (
        <div className="rounded-2xl border bg-card p-5 text-sm">
          <p>Tautan atur ulang tidak valid atau sudah kedaluwarsa. Minta tautan baru untuk melanjutkan.</p>
          <Button asChild className="mt-5 h-11 w-full rounded-xl">
            <Link to="/lupa-password">Minta tautan baru</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit} noValidate>
          <Field id="password" label="Kata sandi baru" type="password" autoComplete="new-password" hint="Minimal 8 karakter" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
          <Field id="confirm" label="Konfirmasi kata sandi" type="password" autoComplete="new-password" value={confirm} error={errors.confirm} onChange={(e) => setConfirm(e.target.value)} />
          {errors.form ? (
            <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger-strong">
              {errors.form}
            </p>
          ) : null}
          <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            Simpan kata sandi
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
