"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controller/user.controller");
const apiKey_1 = require("../middleware/apiKey");
const service_controller_1 = require("../controller/service.controller");
const r = (0, express_1.Router)();
r.use(apiKey_1.requireApiKey); // protege todas las rutas de usuarios (opcional)
r.post("/", user_controller_1.createUser); // POST /users
r.patch("/:id", user_controller_1.updateUser); // PATCH /users/:id
r.get("/", user_controller_1.listUsers); // GET /users
r.patch("/:id/image", service_controller_1.setServiceImage); // NEW
exports.default = r;
//# sourceMappingURL=user.routes.js.map