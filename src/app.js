import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsConfig } from "./config/cors.config.js";
import { env } from "./config/env.config.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { requestLogger } from "./middlewares/requestLogger.middleware.js";
import { routes } from "./routes/index.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");
// Test output stays readable without a line for every request.
if (env.NODE_ENV !== "test") app.use(requestLogger);
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);
