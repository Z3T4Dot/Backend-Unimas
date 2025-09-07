import { z } from "zod";
import { supabase } from "./supabase.client";

export const AddHolidayInput = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),  // YYYY-MM-DD
  specialist_id: z.string().uuid().nullable().optional(), // null => global
  reason: z.string().optional(),
});
export type AddHolidayDTO = z.infer<typeof AddHolidayInput>;

export async function listHolidaysSvc(params: { from?: string; to?: string; specialistId?: string | null }) {
  let q = supabase.from("holidays").select("*");
  if (params.specialistId === null) q = q.is("specialist_id", null);
  else if (params.specialistId) q = q.eq("specialist_id", params.specialistId);
  if (params.from) q = q.gte("day", params.from);
  if (params.to) q = q.lte("day", params.to);
  const { data, error } = await q.order("day");
  if (error) throw new Error(error.message);
  return data;
}

export async function addHolidaySvc(input: AddHolidayDTO) {
  const payload = AddHolidayInput.parse(input);
  const { data, error } = await supabase.from("holidays").insert(payload).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function removeHolidaySvc(id: number) {
  const { error } = await supabase.from("holidays").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return { id };
}
