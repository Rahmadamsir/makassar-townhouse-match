import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useDemoLogin } from "@/hooks/use-demo-login";
import { ROLE_LABEL } from "@/lib/titipin";

export function DemoAccess() {
  const demo = useDemoLogin();
  return (
    <section aria-labelledby="demo-title" className="rounded-2xl border bg-card p-4">
      <p id="demo-title" className="text-sm font-bold">
        Coba mode demo
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Masuk ke Kost Harmoni Makassar dengan data fiktif. Tidak perlu mendaftar.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["admin", "petugas", "penghuni"] as const).map((role) => (
          <Button
            key={role}
            type="button"
            variant="secondary"
            className="h-11 rounded-xl px-2 text-xs sm:text-sm"
            disabled={demo.isPending}
            onClick={() => demo.mutate(role)}
          >
            {demo.isPending && demo.variables === role ? <Loader2 className="animate-spin" /> : null}
            {ROLE_LABEL[role]}
          </Button>
        ))}
      </div>
    </section>
  );
}
