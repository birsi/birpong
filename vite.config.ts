import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

// Phaser's package "exports" hides its internals, so this one pure module (no browser access)
// is aliased by path. That lets the throw model use Phaser's RandomDataGenerator under plain Node.
const rng = fileURLToPath(
  new URL(
    "./node_modules/phaser/src/math/random-data-generator/RandomDataGenerator.js",
    import.meta.url,
  ),
);

/**
 * Serve the Vercel Functions in `api/` from `npm run dev` too, so the leaderboard works without
 * `vercel dev`. `/api/leaderboard` runs the GET or POST export of `api/leaderboard.ts`. Without
 * the production Blob token the board is kept in memory, so it lasts until the dev server restarts.
 */
function apiRoutes(): Plugin {
  return {
    name: "birpong-api-routes",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const route = /^\/api\/([a-z-]+)$/.exec(url.pathname)?.[1];
        const file = route && fileURLToPath(new URL(`./api/${route}.ts`, import.meta.url));
        if (!file || !existsSync(file)) return next();
        try {
          const handlers = (await server.ssrLoadModule(file)) as Record<
            string,
            ((request: Request) => Promise<Response>) | undefined
          >;
          const handler = handlers[req.method ?? "GET"];
          if (!handler) {
            res.statusCode = 405;
            return res.end();
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const response = await handler(
            new Request(url, { method: req.method, headers: req.headers as HeadersInit, body }),
          );
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  resolve: { alias: { "phaser-rng": rng } },
  optimizeDeps: { include: ["phaser-rng"] },
  plugins: [apiRoutes()],
});
