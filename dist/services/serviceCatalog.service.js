"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpsertServiceInput = void 0;
exports.listServicesSvc = listServicesSvc;
exports.upsertServiceSvc = upsertServiceSvc;
exports.updateServiceSvc = updateServiceSvc;
exports.getServicePriceSvc = getServicePriceSvc;
const zod_1 = require("zod");
const supabase_client_1 = require("./supabase.client");
exports.UpsertServiceInput = zod_1.z.object({
    id: zod_1.z.string().uuid().optional(),
    name: zod_1.z.string().min(2),
    duration_min: zod_1.z.number().int().min(5).max(480),
    price: zod_1.z.number().nonnegative(),
    active: zod_1.z.boolean().default(true),
});
async function listServicesSvc() {
    const { data, error } = await supabase_client_1.supabase.from("services").select("*").eq("active", true).order("name");
    if (error)
        throw new Error(error.message);
    return data;
}
async function upsertServiceSvc(input) {
    const payload = exports.UpsertServiceInput.parse(input);
    const { data, error } = await supabase_client_1.supabase.from("services").upsert(payload).select("*").single();
    if (error)
        throw new Error(error.message);
    return data;
}
async function updateServiceSvc(id, input) {
    const { data, error } = await supabase_client_1.supabase.from("services").update(input).eq("id", id).select("*").single();
    if (error)
        throw new Error(error.message);
    return data;
}
async function getServicePriceSvc(id) {
    const { data, error } = await supabase_client_1.supabase.from("services").select("price").eq("id", id).single();
    if (error)
        throw new Error(error.message);
    return data.price;
}
//# sourceMappingURL=serviceCatalog.service.js.map