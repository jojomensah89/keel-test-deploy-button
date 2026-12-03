interface AppEnv extends Env { APP_SECRET: string }

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/health") return Response.json({ ok: true });
    if (path === "/" || path === "/api/status") {
      const count = await env.DB.prepare("SELECT COUNT(*) AS visits FROM visits").first<{ visits: number }>();
      const lastVisit = await env.CACHE.get("last-visit");
      return Response.json({ greeting: env.GREETING, visits: count?.visits ?? 0, lastVisit });
    }
    if (path === "/api/visit") {
      if (request.method !== "POST") return new Response("Use POST", { status: 405, headers: { Allow: "POST" } });
      if (!env.APP_SECRET) return Response.json({ error: "Configure APP_SECRET first" }, { status: 503 });
      if (request.headers.get("Authorization") !== `Bearer ${env.APP_SECRET}`) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      const result = await env.DB.prepare("INSERT INTO visits DEFAULT VALUES").run();
      const lastVisit = new Date().toISOString();
      await env.CACHE.put("last-visit", lastVisit);
      console.info("visit.recorded", { visit: result.meta.last_row_id });
      return Response.json({ id: result.meta.last_row_id, lastVisit }, { status: 201 });
    }
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<AppEnv>;
