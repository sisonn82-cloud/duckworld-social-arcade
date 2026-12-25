import { createFileRoute, Outlet } from "@tanstack/react-router";

import { SiteHeader } from "@/components/site/SiteHeader";

export const Route = createFileRoute("/_authenticated/_site")({
  component: SiteLayout,
});

function SiteLayout() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Outlet />
    </div>
  );
}
