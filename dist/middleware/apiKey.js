"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireApiKey = requireApiKey;
const env_1 = require("../config/env");
function requireApiKey(req, res, next) {
    if (!env_1.env.API_KEY)
        return next();
    const key = req.header("api-key");
    if (key !== env_1.env.API_KEY)
        return res.status(401).json({ ok: false, message: "API key inválida" });
    next();
}
//# sourceMappingURL=apiKey.js.map