import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type EventService = Tables<"event_services"> & {
  remaining: number | null;
  is_sold_out: boolean;
};

interface ServiceAvailabilityRow {
  service_id: string;
  remaining: number | null;
  is_sold_out: boolean | null;
}

export function useEventServices(eventId: string | undefined | null) {
  return useQuery({
    queryKey: ["event_services", eventId],
    queryFn: async () => {
      const [{ data, error }, { data: avail, error: availError }] = await Promise.all([
        supabase
          .from("event_services")
          .select("*")
          .eq("event_id", eventId!)
          .order("display_order", { ascending: true, nullsFirst: false })
          .order("price", { ascending: true }),
        supabase.rpc("get_event_service_availability" as any, { p_event_id: eventId! }),
      ]);
      if (error) throw error;
      if (availError) console.error("Service availability error:", availError.message);

      const availMap = new Map<string, ServiceAvailabilityRow>();
      ((avail as ServiceAvailabilityRow[] | null) ?? []).forEach((r) => availMap.set(r.service_id, r));

      const now = Date.now();
      return (data ?? [])
        .map((s) => {
          const a = availMap.get(s.id);
          return {
            ...s,
            remaining: a?.remaining ?? null,
            is_sold_out: !!a?.is_sold_out,
          } as EventService;
        })
        .filter((s) => {
          if ((s.status ?? "active") !== "active") return false;
          if (s.sales_start && new Date(s.sales_start).getTime() > now) return false;
          if (s.sales_end && new Date(s.sales_end).getTime() < now && !s.is_sold_out) return false;
          return true;
        });
    },
    enabled: !!eventId,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
