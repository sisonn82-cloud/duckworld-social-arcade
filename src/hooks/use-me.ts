import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { meQuery, type Me } from "@/lib/session";

const gate = getRouteApi("/_authenticated");

/** The signed-in player, inside pages behind the sign-in gate. */
export function useMe(): Me {
  const { me } = gate.useRouteContext();
  const { data } = useQuery(meQuery);
  return data ?? me;
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
}
