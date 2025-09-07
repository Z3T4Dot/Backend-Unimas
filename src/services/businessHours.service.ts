import { z } from "zod";
import { supabase } from "./supabase.client";

export const BHEntry = z.object({
  weekday: z.number().int().min(0).max(6),       // 0..6
  open_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  close_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  active: z.boolean().default(true),
});
export type BHEntryDTO = z.infer<typeof BHEntry>;

export async function getBusinessHoursSvc(specialistId?: string | null) {
  const q = supabase.from("business_hours").select("*").eq("active", true);
  const { data, error } = await (specialistId
    ? q.eq("specialist_id", specialistId)
    : q.is("specialist_id", null));
  if (error) throw new Error(error.message);
  return data;
}

export async function upsertBusinessHoursSvc(specialistId: string | null, entries: BHEntryDTO[]) {
  const rows = entries.map((e) => BHEntry.parse(e)).map((e) => ({ ...e, specialist_id: specialistId }));
  const { data, error } = await supabase
    .from("business_hours")
    .upsert(rows, { onConflict: "specialist_id,weekday" })
    .select("*");
  if (error) throw new Error(error.message);
  return data;
}
