import type { IncomingMessage, ServerResponse } from "node:http";
import { getApp } from "../server/app.js";

export function normalizeUrl(url: string) {
  const [path = "/", query] = url.split("?");
  const normalizedPath = path.startsWith("/api/") || path === "/api" || path === "/health" ? path : path === "/" ? "/health" : `/api${path}`;
  return query ? `${normalizedPath}?${query}` : normalizedPath;
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  const app = await getApp();
  const url = request.url ?? "/";
  const normalized = normalizeUrl(url);
  if (normalized !== url) request.url = normalized;
  app.server.emit("request", request, response);
}
