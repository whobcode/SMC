import { Hono } from "hono";

type Bindings = { ASSETS: Fetcher; DB: D1Database };
const app = new Hono<{ Bindings: Bindings }>();

interface ScriptInput { name?: string; path?: string; language?: string; description?: string; tags?: string; url?: string; }

app.get("/api/scripts", async (c) => {
  const q = (c.req.query("q") || "").trim();
  let stmt;
  if (q) {
    const like = `%${q}%`;
    stmt = c.env.DB.prepare(
      "SELECT * FROM scripts WHERE name LIKE ? OR description LIKE ? OR tags LIKE ? OR path LIKE ? ORDER BY updated_at DESC"
    ).bind(like, like, like, like);
  } else {
    stmt = c.env.DB.prepare("SELECT * FROM scripts ORDER BY updated_at DESC LIMIT 500");
  }
  const { results } = await stmt.all();
  return c.json({ data: results });
});

app.post("/api/scripts", async (c) => {
  const b = (await c.req.json().catch(() => null)) as ScriptInput | null;
  if (!b?.name) return c.json({ error: "name required" }, 400);
  const res = await c.env.DB.prepare(
    "INSERT INTO scripts (name, path, language, description, tags, url) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(b.name, b.path ?? null, b.language ?? "python", b.description ?? "", b.tags ?? "", b.url ?? null).run();
  return c.json({ id: res.meta.last_row_id }, 201);
});

app.put("/api/scripts/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const b = (await c.req.json().catch(() => null)) as ScriptInput | null;
  if (!Number.isFinite(id) || !b?.name) return c.json({ error: "id and name required" }, 400);
  await c.env.DB.prepare(
    "UPDATE scripts SET name=?, path=?, language=?, description=?, tags=?, url=?, updated_at=datetime('now') WHERE id=?"
  ).bind(b.name, b.path ?? null, b.language ?? "python", b.description ?? "", b.tags ?? "", b.url ?? null, id).run();
  return c.json({ ok: true });
});

app.delete("/api/scripts/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isFinite(id)) return c.json({ error: "bad id" }, 400);
  await c.env.DB.prepare("DELETE FROM scripts WHERE id=?").bind(id).run();
  return c.json({ ok: true });
});

// Bulk import from a GitHub repo's .py files (handy for seeding from Python-Scripts).
app.post("/api/import", async (c) => {
  const { repo } = (await c.req.json().catch(() => ({}))) as { repo?: string };
  const target = repo || "whobcode/Python-Scripts";
  const info = (await (await fetch(`https://api.github.com/repos/${target}`, { headers: { "User-Agent": "smc" } })).json()) as any;
  const branch = info.default_branch || "main";
  const tree = (await (await fetch(`https://api.github.com/repos/${target}/git/trees/${branch}?recursive=1`, { headers: { "User-Agent": "smc" } })).json()) as any;
  const files = (tree.tree || []).filter((n: any) => n.type === "blob" && n.path.endsWith(".py"));
  let inserted = 0;
  for (const f of files) {
    const name = f.path.split("/").pop();
    const url = `https://raw.githubusercontent.com/${target}/${branch}/${f.path}`;
    const exists = await c.env.DB.prepare("SELECT id FROM scripts WHERE path=?").bind(f.path).first();
    if (!exists) {
      await c.env.DB.prepare("INSERT INTO scripts (name, path, language, url) VALUES (?, ?, 'python', ?)").bind(name, f.path, url).run();
      inserted++;
    }
  }
  return c.json({ repo: target, scanned: files.length, inserted });
});

export default app;
