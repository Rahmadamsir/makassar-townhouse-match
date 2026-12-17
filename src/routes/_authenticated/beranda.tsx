import { createFileRoute } from "@tanstack/react-router";

import { AdminHome, ResidentHome, StaffHome } from "@/components/app/dashboards";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/beranda")({
  head: () => ({
    meta: [
      { title: "Beranda — TitipIn" },
      { name: "description", content: "Ringkasan paket Anda di TitipIn." },
      { property: "og:title", content: "Beranda — TitipIn" },
      { property: "og:description", content: "Ringkasan paket Anda di TitipIn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const me = useMe();
  if (me.admin) return <AdminHome />;
  if (me.staff) return <StaffHome />;
  return <ResidentHome />;
}
