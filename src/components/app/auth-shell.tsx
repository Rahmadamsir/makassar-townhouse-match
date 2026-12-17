import { Link } from "@tanstack/react-router";
import { BellRing, PackageCheck, ShieldCheck } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";

import { Logo, PackageIllustration } from "@/components/app/brand";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const POINTS = [
  { icon: PackageCheck, text: "Setiap paket masuk tercatat dengan foto dan lokasi rak." },
  { icon: BellRing, text: "Penghuni langsung mendapat kabar saat paket tiba." },
  { icon: ShieldCheck, text: "Data paket hanya terlihat oleh pemilik dan petugas berwenang." },
];

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy p-10 text-navy-foreground lg:flex">
        <Link to="/" aria-label="TitipIn, ke halaman awal">
          <Logo tagline />
        </Link>
        <div>
          <PackageIllustration className="h-56 w-72 text-primary" />
          <p className="mt-6 max-w-sm text-3xl leading-tight font-extrabold tracking-tight">Paket Aman, Hati Tenang.</p>
          <ul className="mt-6 space-y-3">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-start gap-3 text-sm text-navy-foreground/80">
                <p.icon className="mt-0.5 size-5 shrink-0 text-navy-foreground" />
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-navy-foreground/60">Untuk kost, apartemen, asrama, dan perumahan.</p>
      </aside>
      <main className="flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md animate-rise">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link to="/" aria-label="TitipIn, ke halaman awal">
              <Logo tagline />
            </Link>
            <PackageIllustration className="h-16 w-20 text-primary" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string | undefined; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn("h-11 rounded-xl", error && "border-destructive", className)}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
