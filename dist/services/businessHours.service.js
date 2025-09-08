"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BHEntry = void 0;
exports.getBusinessHoursSvc = getBusinessHoursSvc;
exports.upsertBusinessHoursSvc = upsertBusinessHoursSvc;
const zod_1 = require("zod");
const supabase_client_1 = require("./supabase.client");
exports.BHEntry = zod_1.z.object({
    weekday: zod_1.z.number().int().min(0).max(6), // 0..6
    open_time: zod_1.z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    close_time: zod_1.z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    active: zod_1.z.boolean().default(true),
});
async function getBusinessHoursSvc(specialistId) {
    const q = supabase_client_1.supabase.from("business_hours").select("*").eq("active", true);
    const { data, error } = await (specialistId
        ? q.eq("specialist_id", specialistId)
        : q.is("specialist_id", null));
    if (error)
        throw new Error(error.message);
    return data;
}
async function upsertBusinessHoursSvc(specialistId, entries) {
    const rows = entries.map((e) => exports.BHEntry.parse(e)).map((e) => ({ ...e, specialist_id: specialistId }));
    const { data, error } = await supabase_client_1.supabase
        .from("business_hours")
        .upsert(rows, { onConflict: "specialist_id,weekday" })
        .select("*");
    if (error)
        throw new Error(error.message);
    return data;
}
//# sourceMappingURL=businessHours.service.js.map