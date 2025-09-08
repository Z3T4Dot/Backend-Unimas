"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddHolidayInput = void 0;
exports.listHolidaysSvc = listHolidaysSvc;
exports.addHolidaySvc = addHolidaySvc;
exports.removeHolidaySvc = removeHolidaySvc;
const zod_1 = require("zod");
const supabase_client_1 = require("./supabase.client");
exports.AddHolidayInput = zod_1.z.object({
    day: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD
    specialist_id: zod_1.z.string().uuid().nullable().optional(), // null => global
    reason: zod_1.z.string().optional(),
});
async function listHolidaysSvc(params) {
    let q = supabase_client_1.supabase.from("holidays").select("*");
    if (params.specialistId === null)
        q = q.is("specialist_id", null);
    else if (params.specialistId)
        q = q.eq("specialist_id", params.specialistId);
    if (params.from)
        q = q.gte("day", params.from);
    if (params.to)
        q = q.lte("day", params.to);
    const { data, error } = await q.order("day");
    if (error)
        throw new Error(error.message);
    return data;
}
async function addHolidaySvc(input) {
    const payload = exports.AddHolidayInput.parse(input);
    const { data, error } = await supabase_client_1.supabase.from("holidays").insert(payload).select("*").single();
    if (error)
        throw new Error(error.message);
    return data;
}
async function removeHolidaySvc(id) {
    const { error } = await supabase_client_1.supabase.from("holidays").delete().eq("id", id);
    if (error)
        throw new Error(error.message);
    return { id };
}
//# sourceMappingURL=holidays.service.js.map