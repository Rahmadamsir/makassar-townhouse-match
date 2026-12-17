import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export interface PropertyStats {
  total: number;
  waiting: number;
  collected: number;
  problem: number;
  returned: number;
  today_in: number;
  today_collected: number;
  over_3_days: number;
  residents: number;
  pending_residents: number;
  staff: number;
  capacity_total: number;
  capacity_used: number;
  avg_wait_hours: number | null;
  arrivals_7d: { date: string; count: number }[];
  couriers: { courier: string; count: number }[];
}

export const statsQuery = (propertyId: string) =>
  queryOptions({
    queryKey: ["stats", propertyId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_property_stats", { _property_id: propertyId });
      if (error) throw error;
      return data as unknown as PropertyStats;
    },
  });

export type Member = Database["public"]["Functions"]["list_property_members"]["Returns"][number];

export const membersQuery = (propertyId: string) =>
  queryOptions({
    queryKey: ["members", propertyId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_property_members", { _property_id: propertyId });
      if (error) throw error;
      return data;
    },
  });

export type Shelf = Database["public"]["Tables"]["storage_shelves"]["Row"];

export const shelvesQuery = (propertyId: string) =>
  queryOptions({
    queryKey: ["shelves", propertyId],
    queryFn: async () => {
      const { data, error } = await supabase.from("storage_shelves").select("*").eq("property_id", propertyId).order("code");
      if (error) throw error;
      return data;
    },
  });

export const activityQuery = (propertyId: string, limit: number) =>
  queryOptions({
    queryKey: ["activity", propertyId, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_logs")
        .select("id, actor_name, action, package_ref, package_id, created_at")
        .eq("property_id", propertyId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });
