import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { ShopItem } from "@/lib/avatar";
import { friendlyError } from "@/lib/session";

export function useBuyItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (item: ShopItem) => {
      const { error } = await supabase.rpc("buy_item", { _item_id: item.id });
      if (error) throw new Error(error.message);
      return item;
    },
    onSuccess: async (item) => {
      toast.success(`${item.name} agora é seu!`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
    onError: (error) => toast.error(friendlyError(error.message)),
  });
}
