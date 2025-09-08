"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controller/auth.controller");
const requireAuth_1 = require("../middleware/requireAuth");
const user_controller_1 = require("../controller/user.controller");
const r = (0, express_1.Router)();
r.post("/login", auth_controller_1.login); // POST /auth/login  {email, password}
r.post("/register", user_controller_1.createUser); // POST /auth/register  {email, password}
r.get("/me", requireAuth_1.requireAuth, async (req, res) => {
    const { supabase } = await Promise.resolve().then(() => __importStar(require("../services/supabase.client")));
    const userId = req.auth.user.id;
    const email = req.auth.user.email;
    const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, role")
        .eq("id", userId)
        .single();
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({
        ok: true,
        user: { id: userId, email, name: data.display_name, role: data.role },
    });
});
exports.default = r;
//# sourceMappingURL=auth.routes.js.map