import type { RequestHandler } from "express";
import { logger } from "./logger";

export function createHttpLogger(): RequestHandler {
  return (req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const level = res.statusCode >= 500 ? "error" : "info";
      logger[level](
        {
          req: { method: req.method, url: req.url?.split("?")[0] },
          res: { statusCode: res.statusCode },
          responseTime: Date.now() - start,
        },
        "request completed"
      );
    });
    next();
  };
}
