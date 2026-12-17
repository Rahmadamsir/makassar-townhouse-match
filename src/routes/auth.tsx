import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell, Field } from "@/components/app/auth-shell";
import { DemoAccess } from "@/components/app/demo-access";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/titipin";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk — TitipIn" },
      { name: "description", content: "Masuk ke TitipIn untuk melihat dan mengelola paket Anda." },
      { property: "og:title", content: "Masuk — TitipIn" },
      { property: "og:description", content: "Masuk ke TitipIn untuk melihat dan mengelola paket Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/beranda", replace: true });
    });
  }, [navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Isi email dan kata sandi Anda.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) {
      setError(friendlyError(signInError));
      return;
    }
    await navigate({ to: "/beranda" });
  };

  return (
    <AuthShell title="Masuk ke TitipIn" description="Gunakan email dan kata sandi akun Anda.">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          id="password"
          label="Kata sandi"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger-strong">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-12 w-full rounded-xl text-base" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          Masuk
        </Button>
        <div className="flex items-center justify-between text-sm">
          <Link to="/lupa-password" className="font-semibold text-primary hover:underline">
            Lupa kata sandi?
          </Link>
          <Link to="/daftar" className="font-semibold text-primary hover:underline">
            Daftar akun baru
          </Link>
        </div>
      </form>
      <div className="mt-8">
        <DemoAccess />
      </div>
    </AuthShell>
  );
}
