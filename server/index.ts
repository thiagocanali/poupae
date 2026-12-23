import { getApp } from "./app.js";

const port = Number(process.env.API_PORT ?? 3333);
const app = await getApp();

try {
  await app.listen({ port, host: process.env.API_HOST ?? "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
