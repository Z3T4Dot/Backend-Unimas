"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFound = notFound;
exports.errorHandler = errorHandler;
function notFound(_req, res) {
    res.status(404).json({ ok: false, error: "Not Found" });
}
function errorHandler(err, _req, res, _next) {
    const status = err?.status || 500;
    const message = err?.message || "Internal Error";
    res.status(status).json({ ok: false, error: message, detail: err?.detail });
}
//# sourceMappingURL=error.js.map