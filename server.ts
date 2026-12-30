import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.disable("x-powered-by");

const isProd = process.env.NODE_ENV === "production";
const port = isProd ? Number(process.env.PORT) || 8080 : Number(process.env.PORT) || 3000;

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(self)");
  next();
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: "ok",
      service: "Public Infrastructure Damage Reporting System",
      backend: "firebase",
      services: ["firebase-auth", "cloud-firestore", "firebase-storage"],
      timestamp: new Date().toISOString(),
    },
  });
});

app.all("/api/*", (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "This application uses Firebase Authentication and Cloud Firestore directly.",
  });
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          maxAge: "1h",
          index: false,
        })
      );
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    } else {
      app.get("*", (_req: Request, res: Response) => {
        res.status(503).json({
          success: false,
          message: "Production build output not found. Run npm run build first.",
        });
      });
    }
  }

  // Centralized error handler (never expose stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Unhandled server error:", err.message);
    res.status(500).json({
      success: false,
      message: isProd ? "Internal server error." : err.message,
    });
  });

  const server = app.listen(port, "0.0.0.0", () => {
    console.log(
      `Public Infrastructure Damage Reporting System server listening on port ${port} (${isProd ? "production" : "development"})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Closing server gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
