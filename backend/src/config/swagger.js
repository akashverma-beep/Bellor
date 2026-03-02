const path = require("path");
const YAML = require("yamljs");
const swaggerUi = require("swagger-ui-express");

const { env } = require("./env");
const { logger } = require("./logger");

// Absolute path so we don't depend on cwd when starting the server.
const swaggerSpecPath = path.join(__dirname, "..", "..", "docs", "openapi.yaml");

let cachedSpec = null;

function loadSwaggerSpec() {
  if (cachedSpec) {
    return cachedSpec;
  }

  try {
    const doc = YAML.load(swaggerSpecPath);
    const spec = JSON.parse(JSON.stringify(doc));

    // Keep the documented port in sync with the running server.
    if (Array.isArray(spec.servers)) {
      const port = String(env.PORT);
      spec.servers = spec.servers.map((server) => {
        if (server?.variables?.port) {
          return {
            ...server,
            variables: {
              ...server.variables,
              port: { ...server.variables.port, default: port },
            },
          };
        }
        return server;
      });
    }

    cachedSpec = spec;
  } catch (err) {
    logger.error("Failed to load OpenAPI spec", {
      message: err.message,
      swaggerSpecPath,
    });

    cachedSpec = {
      openapi: "3.0.3",
      info: {
        title: "Bellor API",
        version: "1.0.0",
        description: "OpenAPI spec could not be loaded. Check server logs.",
      },
      paths: {},
    };
  }

  return cachedSpec;
}

function setupSwagger(app) {
  const spec = loadSwaggerSpec();

  app.get("/api/docs.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(spec);
  });

  app.use(
    "/api/docs",
    swaggerUi.serve,
    swaggerUi.setup(spec, {
      explorer: true,
      customSiteTitle: "Bellor API Docs",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    })
  );
}

module.exports = {
  setupSwagger,
  loadSwaggerSpec,
  swaggerSpecPath,
};
