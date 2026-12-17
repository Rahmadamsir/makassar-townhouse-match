import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { enterDemo } from "@/lib/demo.functions";
import type { AppRole } from "@/lib/titipin";

/** Masuk ke properti demo sebagai salah satu peran fiktif. */
export function useDemoLogin() {
  const enter = useServerFn(enterDemo);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (role: AppRole) => {
      const result = await enter({ data: { role } });
      if (!result.ok) throw new Error(result.error);
      const { error } = await supabase.auth.verifyOtp({ token_hash: result.tokenHash, type: "magiclink" });
      if (error) throw new Error("Mode demo belum dapat dibuka. Silakan coba lagi.");
      queryClient.clear();
    },
    onSuccess: () => navigate({ to: "/beranda" }),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Mode demo belum dapat dibuka."),
  });
}
