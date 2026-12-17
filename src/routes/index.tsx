import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { BellRing, PackageCheck, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo, PackageIllustration } from "@/components/app/brand";
import { DemoAccess } from "@/components/app/demo-access";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TitipIn — Paket Aman, Hati Tenang" },
      { name: "description", content: "Aplikasi pengelolaan paket untuk kost, apartemen, dan asrama di Indonesia." },
      { property: "og:title", content: "TitipIn — Paket Aman, Hati Tenang" },
      { property: "og:description", content: "Aplikasi pengelolaan paket untuk kost, apartemen, dan asrama di Indonesia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SLIDES = [
  {
    icon: PackageCheck,
    title: "Paket tercatat rapi",
    text: "Petugas mencatat setiap paket masuk lengkap dengan foto, ekspedisi, dan lokasi rak.",
  },
  {
    icon: BellRing,
    title: "Kabar sampai seketika",
    text: "Penghuni mendapat notifikasi di aplikasi begitu paketnya tersimpan.",
  },
  {
    icon: ShieldCheck,
    title: "Privasi tetap terjaga",
    text: "Paket Anda hanya terlihat oleh Anda dan petugas tempat tinggal Anda.",
  },
];

function Index() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const slide = SLIDES[step] ?? SLIDES[0];

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/beranda", replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 px-5 py-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <Logo tagline />
          <PackageIllustration className="mt-8 h-44 w-56 text-primary lg:h-56 lg:w-72" />
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">Paket Aman, Hati Tenang</h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            Pengelolaan paket digital untuk kost, apartemen, asrama, dan perumahan.
          </p>
        </div>

        <div className="mx-auto w-full max-w-md space-y-4">
          {slide ? (
            <section aria-live="polite" className="rounded-3xl border bg-card p-6 shadow-card">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                <slide.icon className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{slide.title}</h2>
              <p className="mt-1 min-h-12 text-sm text-muted-foreground">{slide.text}</p>
              <div className="mt-5 flex items-center justify-between">
                <div className="flex gap-1.5">
                  {SLIDES.map((s, i) => (
                    <button
                      key={s.title}
                      type="button"
                      aria-label={`Langkah ${i + 1}: ${s.title}`}
                      aria-current={i === step ? "step" : undefined}
                      onClick={() => setStep(i)}
                      className="flex h-11 items-center px-1"
                    >
                      <span className={cn("h-2 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-2 bg-border")} />
                    </button>
                  ))}
                </div>
                {step < SLIDES.length - 1 ? (
                  <Button variant="ghost" className="h-11 rounded-xl" onClick={() => setStep(step + 1)}>
                    Lanjut
                  </Button>
                ) : null}
              </div>
            </section>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <Button asChild className="h-12 rounded-xl text-base">
              <Link to="/auth">Masuk</Link>
            </Button>
            <Button asChild variant="outline" className="h-12 rounded-xl text-base">
              <Link to="/daftar">Daftar</Link>
            </Button>
          </div>
          <DemoAccess />
        </div>
      </div>
    </div>
  );
}
