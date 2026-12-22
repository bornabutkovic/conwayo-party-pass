import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseAccommodationOffer, type AccHotel } from "@/lib/accommodation";

/** Hotels, room types and free rooms per night for an event. Empty when nothing is offered or the call fails. */
export function useAccommodationOffer(eventId: string | undefined | null) {
  return useQuery({
    queryKey: ["acc_public_offer", eventId],
    queryFn: async (): Promise<AccHotel[]> => {
      const { data, error } = await supabase.rpc("acc_public_offer" as any, { p_event_id: eventId! });
      if (error) {
        console.error("Accommodation offer error:", error.message);
        return [];
      }
      return parseAccommodationOffer(data);
    },
    enabled: !!eventId,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
