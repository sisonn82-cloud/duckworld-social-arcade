import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    let me = await context.queryClient.fetchQuery(meQuery);
    if (!me || me.userId !== data.user.id) {
      me = await context.queryClient.fetchQuery({ ...meQuery, staleTime: 0 });
    }
    if (!me) throw redirect({ to: "/auth" });
    if (me.ban && location.pathname !== "/suspenso") throw redirect({ to: "/suspenso" });
    if (!me.ban && !me.onboarded && location.pathname !== "/bem-vindo") {
      throw redirect({ to: "/bem-vindo" });
    }
    return { me };
  },
  component: () => <Outlet />,
});
