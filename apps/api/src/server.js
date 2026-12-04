"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
// apps/api/src/server.ts
require("dotenv/config");
var app_1 = require("./app");
var port = Number((_a = process.env.PORT) !== null && _a !== void 0 ? _a : 4000);
var app = (0, app_1.createApp)();
app.listen(port, function () {
    console.log("API listening on http://localhost:".concat(port));
});
