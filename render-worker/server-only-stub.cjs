/* eslint-disable @typescript-eslint/no-require-imports */
// Вне Next пакета `server-only` нет, а серверные модули сайта его импортируют. Подставляем пустой модуль из самого Next.
const Module = require("node:module");
const path = require("node:path");
const empty = path.join(__dirname, "..", "node_modules", "next", "dist", "compiled", "server-only", "empty.js");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? empty : resolve.call(this, request, ...rest);
};
