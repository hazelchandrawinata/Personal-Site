import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, isAbsolute, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const types = {
    ".css": "text/css",
    ".html": "text/html",
    ".js": "text/javascript",
    ".png": "image/png",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml"
};

createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const file = normalize(join(root, relativePath));
    const resolved = relative(root, file);
    if (resolved === ".." || resolved.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)
        || isAbsolute(resolved)) {
        response.writeHead(403).end("Forbidden");
        return;
    }
    try {
        response.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
        response.end(await readFile(file));
    } catch {
        response.writeHead(404).end("Not found");
    }
}).listen(4173, "127.0.0.1", () => {
    console.log("Website ready at http://127.0.0.1:4173");
});
