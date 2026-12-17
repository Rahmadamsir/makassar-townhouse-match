import { useQuery } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import {
  Bell,
  Boxes,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  User,
  Users,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { LogoMark } from "@/components/app/brand";
import { InitialsAvatar } from "@/components/app/shared";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useDemoLogin } from "@/hooks/use-demo-login";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/me";
import { ROLE_LABEL, type AppRole } from "@/lib/titipin";
import { cn } from "@/lib/utils";

interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

function navFor(role: AppRole | null, admin: boolean): { all: NavItem[]; bottom: NavItem[]; primary: NavItem | null } {
  const profile: NavItem = { to: "/profil", label: "Profil", icon: User };
  const notif: NavItem = { to: "/notifikasi", label: "Notifikasi", icon: Bell };
  if (role === "admin" || role === "petugas") {
    const home: NavItem = { to: "/beranda", label: admin ? "Dashboard" : "Beranda", icon: admin ? LayoutDashboard : Home };
    const packages: NavItem = { to: "/paket", label: "Data Paket", icon: Package, exact: true };
    const incoming: NavItem = { to: "/paket/baru", label: "Paket Masuk", icon: PackagePlus };
    const shelves: NavItem = { to: "/rak", label: "Data Rak", icon: Boxes };
    const residents: NavItem = { to: "/penghuni", label: "Data Penghuni", icon: Users };
    const staff: NavItem = { to: "/petugas", label: "Data Petugas", icon: ShieldCheck };
    return {
      all: [home, packages, incoming, residents, ...(admin ? [staff] : []), shelves, notif, profile],
      bottom: [home, { ...packages, label: "Paket" }, { ...shelves, label: "Rak" }],
      primary: { ...incoming, label: "Terima" },
    };
  }
  const home: NavItem = { to: "/beranda", label: "Beranda", icon: Home };
  const packages: NavItem = { to: "/paket", label: "Paket", icon: Package };
  return { all: [home, { ...packages, label: "Paket Saya" }, notif, profile], bottom: [home, packages, notif, profile], primary: null };
}

function useUnreadCount(userId: string) {
  return useQuery({
    queryKey: ["notifications", "unread", userId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 60_000,
  });
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

function DemoBar({ role }: { role: AppRole | null }) {
  const demo = useDemoLogin();
  return (
    <div className="bg-navy text-navy-foreground">
      <div className="mx-auto flex min-h-11 items-center justify-between gap-3 px-4 py-1.5 text-xs sm:text-sm">
        <p className="min-w-0 truncate">
          <span className="font-bold">Mode Demo</span> · semua data fiktif
        </p>
        <Select
          value={role ?? "penghuni"}
          disabled={demo.isPending}
          onValueChange={(value) => demo.mutate(value as AppRole)}
        >
          <SelectTrigger aria-label="Ganti peran demo" className="h-8 w-40 shrink-0 border-navy-foreground/30 bg-transparent text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["admin", "petugas", "penghuni"] as const).map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABEL[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

const linkBase =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";
const linkActive = "bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground";

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const nav = navFor(me.role, me.admin);
  const unread = useUnreadCount(me.userId).data ?? 0;
  const online = useOnline();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {me.property.isDemo ? <DemoBar role={me.role} /> : null}
      {!online ? (
        <div role="status" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-sm font-semibold text-warning-strong">
          <WifiOff className="size-4" /> Anda sedang offline. Data mungkin belum terbaru.
        </div>
      ) : null}
      <div className="flex">
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-sidebar p-3 transition-[width] lg:flex",
            collapsed ? "w-[76px]" : "w-64",
          )}
        >
          <div className={cn("flex h-14 items-center gap-2.5 px-1.5", collapsed && "justify-center")}>
            <LogoMark />
            {!collapsed ? (
              <div className="min-w-0 leading-tight">
                <p className="text-lg font-extrabold tracking-tight">
                  Titip<span className="text-primary">In</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">{me.property.name}</p>
              </div>
            ) : null}
          </div>
          <nav className="mt-4 flex-1 space-y-1 overflow-y-auto" aria-label="Menu utama">
            {nav.all.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.exact ?? false }}
                className={cn(linkBase, collapsed && "justify-center px-0")}
                activeProps={{ className: linkActive }}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="size-5 shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : <span className="sr-only">{item.label}</span>}
                {!collapsed && item.to === "/notifikasi" && unread > 0 ? (
                  <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread}</span>
                ) : null}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={cn(linkBase, "w-full", collapsed && "justify-center px-0")}
            aria-label={collapsed ? "Lebarkan menu" : "Ciutkan menu"}
          >
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
            {!collapsed ? <span>Ciutkan menu</span> : null}
          </button>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
            <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <LogoMark className="lg:hidden" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-bold">{me.property.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {me.role ? ROLE_LABEL[me.role] : "Pengguna"}
                    {me.membership?.roomNumber ? ` · Kamar ${me.membership.roomNumber}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  to="/notifikasi"
                  aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
                  className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  <Bell className="size-5" />
                  {unread > 0 ? (
                    <span className="absolute top-1.5 right-1.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  ) : null}
                </Link>
                <Link to="/profil" aria-label="Profil saya" className="rounded-full focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden">
                  <InitialsAvatar name={me.fullName} />
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-6xl animate-rise px-4 pt-6 pb-safe-nav sm:px-6 lg:pb-12">{children}</main>
        </div>
      </div>

      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-between rounded-3xl border bg-card px-2 py-1.5 shadow-float">
          {nav.bottom.slice(0, nav.primary ? 2 : 4).map((item) => (
            <BottomLink key={item.to} item={item} badge={item.to === "/notifikasi" ? unread : 0} />
          ))}
          {nav.primary ? (
            <>
              <Link
                to={nav.primary.to}
                aria-label="Terima paket masuk"
                className="-mt-7 inline-flex size-16 shrink-0 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-float ring-4 ring-background transition-transform active:scale-95 focus-visible:outline-hidden"
              >
                <nav.primary.icon className="size-6" />
                <span className="text-[10px] font-bold">{nav.primary.label}</span>
              </Link>
              {nav.bottom.slice(2).map((item) => (
                <BottomLink key={item.to} item={item} badge={0} />
              ))}
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger className="flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden">
                  <Menu className="size-5" />
                  Menu
                </SheetTrigger>
                <SheetContent side="bottom" className="rounded-t-3xl">
                  <SheetHeader>
                    <SheetTitle>Menu</SheetTitle>
                  </SheetHeader>
                  <div className="grid grid-cols-2 gap-2 px-4 pb-6">
                    {nav.all.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMenuOpen(false)}
                        activeOptions={{ exact: item.exact ?? false }}
                        className={cn(linkBase, "border")}
                        activeProps={{ className: linkActive }}
                      >
                        <item.icon className="size-5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    ))}
                  </div>
                </SheetContent>
              </Sheet>
            </>
          ) : null}
        </div>
      </nav>
    </div>
  );
}

function BottomLink({ item, badge }: { item: NavItem; badge: number }) {
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.exact ?? false }}
      className="relative flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
      activeProps={{ className: "text-primary bg-secondary" }}
    >
      <item.icon className="size-5" />
      {item.label}
      {badge > 0 ? <span className="absolute top-1.5 right-3 size-2 rounded-full bg-destructive" /> : null}
    </Link>
  );
}
