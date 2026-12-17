import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck, Package } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { useMe } from "@/lib/me";
import { formatRelative, friendlyError } from "@/lib/titipin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifikasi")({
  head: () => pageHead("Notifikasi", "Kabar terbaru tentang paket dan akun Anda."),
  component: NotificationsPage,
});

function NotificationsPage() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications", "list", me.userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, title, body, package_id, read_at, created_at")
        .eq("user_id", me.userId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string | null) => {
      let query = supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", me.userId).is("read_at", null);
      if (id) query = query.eq("id", id);
      const { error } = await query;
      if (error) throw error;
      return id;
    },
    onSuccess: async (id) => {
      if (!id) toast.success("Semua notifikasi ditandai sudah dibaca");
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => toast.error(friendlyError(error)),
  });

  const unread = (list.data ?? []).filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifikasi"
        description={unread > 0 ? `${unread} belum dibaca` : "Semua sudah dibaca"}
        action={
          unread > 0 ? (
            <Button variant="outline" className="h-11 rounded-xl" disabled={markRead.isPending} onClick={() => markRead.mutate(null)}>
              <CheckCheck /> <span className="hidden sm:inline">Tandai semua dibaca</span>
            </Button>
          ) : undefined
        }
      />
      {list.isPending ? (
        <ListSkeleton />
      ) : list.isError ? (
        <ErrorState onRetry={() => void list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState title="Belum ada notifikasi" description="Kabar tentang paket Anda akan muncul di sini." />
      ) : (
        <ul className="space-y-2">
          {list.data.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  if (!n.read_at) markRead.mutate(n.id);
                  if (n.package_id) void navigate({ to: "/paket/$id", params: { id: n.package_id } });
                }}
                className={cn(
                  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-2xl border bg-card p-4 text-left transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                  !n.read_at && "border-primary/30 bg-secondary/40",
                )}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  {n.package_id ? <Package className="size-5" /> : <Bell className="size-5" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{n.title}</span>
                  <span className="block text-sm text-muted-foreground">{n.body}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{formatRelative(n.created_at)}</span>
                </span>
                {!n.read_at ? <span className="mt-1.5 size-2.5 rounded-full bg-primary" aria-label="Belum dibaca" /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
