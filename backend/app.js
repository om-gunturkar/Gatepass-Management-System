import express from "express";
import cors from "cors";
import { allowedOrigins, isProduction } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import routes from "./routes/index.js";

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

const isAllowed = (origin) =>
  !origin || allowedOrigins.includes(origin) || (!isProduction && LOCAL_ORIGIN.test(origin));

const app = express();

// Hosts such as Render put one proxy in front of the app, and login limits need the visitor's real IP
if (isProduction) app.set("trust proxy", 1);

app.use(cors({ origin: (origin, callback) => callback(null, isAllowed(origin)) }));
app.use(express.json({ limit: "120kb" }));
app.get("/", (req, res) => res.send("Gatepass API is running"));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

export default app;
