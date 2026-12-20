const cors = require("cors");
const helmet = require("helmet");

const LOCAL_FRONTEND_ORIGIN = "http://localhost:5173";

const getConfiguredFrontendOrigin = (value) => {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(value.trim());
  } catch {
    throw new Error("FRONTEND_ORIGIN must be a valid HTTPS origin.");
  }

  if (
    parsedOrigin.protocol !== "https:" ||
    parsedOrigin.origin === "null" ||
    parsedOrigin.username ||
    parsedOrigin.password ||
    parsedOrigin.pathname !== "/" ||
    parsedOrigin.search ||
    parsedOrigin.hash
  ) {
    throw new Error("FRONTEND_ORIGIN must be an HTTPS origin without a path.");
  }

  return parsedOrigin.origin;
};

const configureSecurity = (
  app,
  { productionFrontendOrigin = process.env.FRONTEND_ORIGIN } = {}
) => {
  const allowedOrigins = new Set([LOCAL_FRONTEND_ORIGIN]);
  const configuredOrigin = getConfiguredFrontendOrigin(productionFrontendOrigin);

  if (configuredOrigin) {
    allowedOrigins.add(configuredOrigin);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          connectSrc: [
            "'self'",
            "http://localhost:5000",
            "http://localhost:5173",
            "ws://localhost:5173",
            "https:",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "http://localhost:5000",
            "https:",
          ],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'"],
          scriptSrcAttr: ["'none'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],
          upgradeInsecureRequests: null,
        },
      },
      crossOriginResourcePolicy: { policy: "cross-origin" },
      xFrameOptions: { action: "deny" },
    })
  );

  app.use((req, res, next) => {
    const requestOrigin = req.get("Origin");
    if (requestOrigin && !allowedOrigins.has(requestOrigin)) {
      return res.status(403).json({ message: "Origin is not allowed." });
    }

    return next();
  });

  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        callback(null, Boolean(requestOrigin && allowedOrigins.has(requestOrigin)));
      },
    })
  );
};

module.exports = { configureSecurity };
