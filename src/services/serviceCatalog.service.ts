import { z } from "zod";
import { supabase } from "./supabase.client";

export const UpsertServiceInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2),
  duration_min: z.number().int().min(5).max(480),
  price: z.number().nonnegative(),
  active: z.boolean().default(true),
});
export type UpsertServiceDTO = z.infer<typeof UpsertServiceInput>;

export async function listServicesSvc() {
  const { data, error } = await supabase.from("services").select("*").eq("active", true).order("name");
  if (error) throw new Error(error.message);
  return data;
}

export async function upsertServiceSvc(input: UpsertServiceDTO) {
  const payload = UpsertServiceInput.parse(input);
  const { data, error } = await supabase.from("services").upsert(payload).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateServiceSvc(id: string, input: Partial<UpsertServiceDTO>) {
  const { data, error } = await supabase.from("services").update(input).eq("id", id).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getServicePriceSvc(id: string) {
  const { data, error } = await supabase.from("services").select("price").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data.price as number;
}
