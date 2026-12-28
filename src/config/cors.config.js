import { env } from "./env.config.js";

export const corsConfig = { origin: env.CLIENT_ORIGINS, credentials: true };
