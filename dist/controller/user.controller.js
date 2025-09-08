"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsers = exports.updateUser = exports.createUser = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const user_service_1 = require("../services/user.service");
exports.createUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const payload = user_service_1.CreateUserInput.parse(req.body);
    const user = await (0, user_service_1.createUserSvc)(payload);
    res.json({ ok: true, user });
});
exports.updateUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const id = req.params.id;
    if (!id)
        return res.status(400).json({ ok: false, error: "Missing :id" });
    const payload = user_service_1.UpdateUserInput.parse(req.body);
    const out = await (0, user_service_1.updateUserSvc)(id, payload);
    res.json({ ok: true, ...out });
});
exports.listUsers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const perPage = Math.min(Number(req.query.perPage ?? 100), 1000);
    const users = await (0, user_service_1.listUsersSvc)(page, perPage);
    res.json({ ok: true, page, perPage, total: users.length, users });
});
//# sourceMappingURL=user.controller.js.map