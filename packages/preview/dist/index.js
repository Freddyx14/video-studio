// ../db/src/client.ts
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
var createDbFromDialect = (dialect) => new Kysely({ dialect });
function createDb(connectionString) {
  return createDbFromDialect(new PostgresDialect({ pool: new pg.Pool({ connectionString, max: 10 }) }));
}
var json = (value) => JSON.stringify(value);

// ../shared/src/token-verifier.ts
import { createRemoteJWKSet, jwtVerify } from "jose";

// ../shared/src/env.ts
function readEnv(shape, source = process.env) {
  const out = {};
  const missing = [];
  for (const [name, spec] of Object.entries(shape)) {
    const raw = source[name]?.trim();
    const value = raw ? raw : spec.required ? void 0 : spec.default;
    if (spec.required && !value) missing.push(name);
    out[name] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. See .env.example.`
    );
  }
  return out;
}

// ../shared/src/signed-token.ts
import { createHmac, timingSafeEqual } from "crypto";
function verifyToken(token, secret, now = Date.now()) {
  const [body, signature, extra] = (token ?? "").split(".");
  if (!body || !signature || extra !== void 0) return null;
  const expected = createHmac("sha256", secret).update(body).digest();
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return typeof payload.exp === "number" && payload.exp * 1e3 > now ? payload : null;
  } catch {
    return null;
  }
}

// ../shared/src/public-url.ts
import { lookup } from "dns/promises";
import { isIP } from "net";

// ../shared/src/secret-box.ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

// ../shared/src/theme-files.ts
function themeFilePath(file, shaderDir = "custom") {
  switch (file.kind) {
    case "font":
      return `fonts/files/${file.file_name}`;
    case "shader":
      return `${file.category}/${shaderDir}/${file.item_id}.glsl`;
    case "piece":
      return `${file.category}/pieces/${file.item_id}.js`;
    case "kit":
      return "kit.js";
    case "captions":
      return "captions/styles.js";
    case "lottie":
      return `lottie/animations/${file.item_id}.json`;
    case "art":
      return `art/${file.file_name}`;
    case "effects":
      return "effects/theme_effects.py";
    case "transitions":
      return "transitions/theme_transitions.py";
  }
}
function themeFileEntry(file) {
  switch (file.kind) {
    case "font":
      return { id: file.item_id, family: file.meta?.family ?? file.name, file: `files/${file.file_name}`, group: "Yours", weights: file.meta?.weights ?? [400] };
    case "shader":
      return { id: file.item_id, name: file.name, group: "Yours", description: file.description ?? "" };
    case "piece":
      return { id: file.item_id, name: file.name, group: "Yours", piece: `${file.category}/${file.item_id}`, description: file.description ?? "" };
    case "lottie":
      return { id: file.item_id, name: file.name, group: "Yours", piece: `lottie/${file.item_id}`, description: file.description ?? "" };
    case "kit":
    case "captions":
    case "art":
    case "effects":
    case "transitions":
      return null;
  }
}
var THEME_FILE_LIMITS = { font: 8 * 1024 * 1024, art: 8 * 1024 * 1024, piece: 300 * 1024, kit: 300 * 1024, captions: 300 * 1024, lottie: 600 * 1024, shader: 40 * 1024, effects: 300 * 1024, transitions: 300 * 1024 };

// ../storage/src/file.ts
import { createHmac as createHmac2, timingSafeEqual as timingSafeEqual2 } from "crypto";
import { copyFile, mkdir, readFile, rm, stat, writeFile } from "fs/promises";
import { dirname, join, normalize, sep } from "path";

// ../storage/src/memory.ts
import { mkdir as mkdir2, readFile as readFile2, writeFile as writeFile2 } from "fs/promises";
import { dirname as dirname2 } from "path";

// ../storage/src/supabase.ts
import { createClient } from "@supabase/supabase-js";
import { createReadStream, createWriteStream } from "fs";
import { mkdir as mkdir3 } from "fs/promises";
import { dirname as dirname3 } from "path";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
function createSupabaseStorage(options) {
  const bucketName = options.bucket ?? "media";
  const client = createClient(options.url, options.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const bucket = client.storage.from(bucketName);
  const waiting = /* @__PURE__ */ new Map();
  const BATCH = 200;
  const flush = async (expiresInSeconds) => {
    const asked = waiting.get(expiresInSeconds) ?? [];
    waiting.delete(expiresInSeconds);
    for (let at = 0; at < asked.length; at += BATCH) {
      const part = asked.slice(at, at + BATCH);
      try {
        const { data, error } = await bucket.createSignedUrls([...new Set(part.map((entry) => entry.key))], expiresInSeconds);
        if (error || !data) throw new Error(error?.message ?? "no answer");
        const links = new Map(data.map((entry) => [entry.path, entry.signedUrl]));
        for (const entry of part) {
          const link = links.get(entry.key);
          if (link) entry.resolve(link);
          else entry.reject(new Error(`Could not sign ${entry.key}: it is not in storage.`));
        }
      } catch (error) {
        for (const entry of part) entry.reject(new Error(`Could not sign ${entry.key}: ${error.message}`));
      }
    }
  };
  const downloadUrl = (key, expiresInSeconds) => new Promise((resolve2, reject) => {
    const list = waiting.get(expiresInSeconds);
    if (list) return void list.push({ key, resolve: resolve2, reject });
    waiting.set(expiresInSeconds, [{ key, resolve: resolve2, reject }]);
    setImmediate(() => void flush(expiresInSeconds));
  });
  return {
    async createUploadTarget(key, contentType) {
      const { data, error } = await bucket.createSignedUploadUrl(key, { upsert: true });
      if (error) throw new Error(`Could not prepare the upload of ${key}: ${error.message}`);
      return { url: data.signedUrl, method: "PUT", headers: { "content-type": contentType, "x-upsert": "true" } };
    },
    createDownloadUrl: downloadUrl,
    async size(key) {
      const { data, error } = await bucket.info(key);
      if (error || !data) return null;
      return data.size ?? null;
    },
    async readText(key) {
      const { data, error } = await bucket.download(key);
      return error || !data ? null : data.text();
    },
    async downloadTo(key, file) {
      const response = await fetch(await downloadUrl(key, 600));
      if (!response.ok || !response.body) throw new Error(`Could not download ${key}: ${response.status}`);
      await mkdir3(dirname3(file), { recursive: true });
      await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
    },
    async putText(key, text, contentType) {
      const { error } = await bucket.upload(key, Buffer.from(text), { contentType, upsert: true });
      if (error) throw new Error(`Could not store ${key}: ${error.message}`);
    },
    async uploadFrom(key, file, contentType) {
      const { error } = await bucket.upload(key, createReadStream(file), { contentType, upsert: true, duplex: "half" });
      if (error) throw new Error(`Could not upload ${key}: ${error.message}`);
    },
    async copy(from, to) {
      await bucket.remove([to]);
      const { error } = await bucket.copy(from, to);
      if (error) throw new Error(`Could not copy ${from}: ${error.message}`);
    },
    async remove(keys) {
      for (let start = 0; start < keys.length; start += 500) {
        const { error } = await bucket.remove(keys.slice(start, start + 500));
        if (error) throw new Error(`Could not remove files: ${error.message}`);
      }
    }
  };
}

// src/index.ts
import { existsSync as existsSync2 } from "fs";
import { resolve } from "path";

// ../engine/vendor/settings-defaults.json
var settings_defaults_default = {
  _about: "Defaults for everyone. Do not edit to make it yours: put your own values in settings/user.json (git-ignored; copy settings/user.example.json). Anything you set there wins over this file, key by key.",
  me: {
    name: "Your Name",
    handle: "yourhandle",
    role: "Creator",
    brand: "",
    keyword: "GUIDE",
    avatar: ""
  },
  audio: {
    voiceLufs: -14,
    truePeak: -1.5,
    music: {
      gain: -15,
      max: -10,
      duck: 6
    },
    effects: {
      gain: -14,
      offset: 6,
      max: -4,
      duck: 4
    }
  },
  captions: {
    bottom: 1650
  },
  voice: {
    provider: "kokoro"
  },
  style: {
    cookiesBrowser: ""
  }
};

// ../engine/src/settings.ts
var isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
function mergeSettings(base, over) {
  if (!isObject(base) || !isObject(over)) return over === void 0 ? base : over;
  const out = { ...base };
  for (const [key, value] of Object.entries(over)) out[key] = mergeSettings(base[key], value);
  for (const key of Object.keys(out)) if (key.startsWith("_")) delete out[key];
  return out;
}
var mergedSettings = (own) => mergeSettings(settings_defaults_default, own);

// src/server.ts
import Fastify from "fastify";
import { createReadStream as createReadStream2, existsSync, readFileSync, statSync } from "fs";
import { extname, join as join2, normalize as normalize2, sep as sep2 } from "path";
var COOKIE = "cs_preview";
var LIBRARY_COOKIE = "cs_library";
var LIBRARY_PAGE = /^\/(library\/_shared\/stage\.html|embed\/caption\.html)\?[A-Za-z0-9_.~%&=+\/-]*$/;
var STATIC_ROOTS = ["library", "pipeline", "dashboard", "gallery"];
var TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};
var cookieOf = (request, cookie = COOKIE) => (request.headers.cookie ?? "").split(";").map((part) => part.trim().split("=")).find(([name]) => name === cookie)?.[1];
function buildPreviewServer(options) {
  const { db: db2, storage, pipelineDir: pipelineDir2 } = options;
  const app2 = Fastify({
    logger: {
      level: options.logLevel ?? "info",
      // The sign-in link carries its token in the query string: never write it to the log.
      serializers: { req: (request) => ({ method: request.method, url: request.url.split("?")[0] }) },
      ...options.isDev ? { transport: { target: "pino-pretty" } } : {}
    },
    trustProxy: true,
    bodyLimit: 64 * 1024
  });
  app2.addContentTypeParser("*", { parseAs: "string" }, (_request, body, done) => done(null, body));
  app2.addHook("onSend", async (_request, reply) => {
    reply.header("content-security-policy", `frame-ancestors 'self' ${options.webOrigins.join(" ")}`);
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
  });
  const sessionOf = (request) => verifyToken(cookieOf(request), options.secret);
  const notFound = (reply) => reply.status(404).type("text/plain").send("Not found");
  function staticFile(urlPath) {
    const relative = normalize2(decodeURIComponent(urlPath)).replace(/^[/\\]+/, "");
    const parts = relative.split(sep2);
    if (!STATIC_ROOTS.includes(parts[0] ?? "") || parts.some((part) => part.startsWith(".") || part === "")) return null;
    const file = join2(pipelineDir2, relative);
    return file.startsWith(join2(pipelineDir2, parts[0]) + sep2) ? file : null;
  }
  const parentOf = (themeDir) => {
    try {
      const parent = JSON.parse(readFileSync(join2(themeDir, "theme.json"), "utf8")).extends;
      return typeof parent === "string" && /^[a-z0-9-]+$/.test(parent) && existsSync(join2(themeDir, "..", parent)) ? parent : null;
    } catch {
      return null;
    }
  };
  function send(reply, file) {
    if (!existsSync(file) || !statSync(file).isFile()) return notFound(reply);
    return reply.type(TYPES[extname(file).toLowerCase()] ?? "application/octet-stream").header("cache-control", "public, max-age=300").header("access-control-allow-origin", "*").send(createReadStream2(file));
  }
  app2.get("/start", async (request, reply) => {
    const token = request.query.token;
    const session = verifyToken(token, options.secret);
    if (!session) return reply.status(403).type("text/plain").send("This preview link has expired. Open the preview again from the project page.");
    const scope = request.protocol === "https" ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax";
    return reply.header("set-cookie", `${COOKIE}=${token}; Path=/; HttpOnly; ${scope}; Max-Age=3600`).redirect(`${request.query.view === "storyboard" ? "/embed/storyboard-player.html" : "/pipeline/draft/"}?project=${encodeURIComponent(session.project)}`);
  });
  app2.get("/library-start", async (request, reply) => {
    const { token, to } = request.query;
    const viewer = verifyToken(token, options.secret);
    if (!viewer || viewer.library !== true) return reply.status(403).type("text/plain").send("This preview link has expired. Reload the Library page.");
    if (!to || !LIBRARY_PAGE.test(to)) return reply.status(400).type("text/plain").send("That is not a page of the library.");
    const scope = request.protocol === "https" ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax";
    return reply.header("set-cookie", `${LIBRARY_COOKIE}=${token}; Path=/library/themes; HttpOnly; ${scope}; Max-Age=3600`).redirect(to);
  });
  app2.get("/health", async () => ({ status: "ok" }));
  app2.get(
    "/embed/caption.html",
    async (_request, reply) => reply.type(TYPES[".html"]).header("cache-control", "public, max-age=300").send(readFileSync(join2(options.staticDir ?? join2(import.meta.dirname, "../static"), "caption.html"), "utf8"))
  );
  app2.get(
    "/embed/storyboard-player.html",
    async (_request, reply) => reply.type(TYPES[".html"]).header("cache-control", "no-store").send(readFileSync(join2(options.staticDir ?? join2(import.meta.dirname, "../static"), "storyboard-player.html"), "utf8"))
  );
  app2.get("/library/_shared/music/:file", async (request, reply) => {
    const session = sessionOf(request);
    const name = /^([a-z0-9][a-z0-9_-]{0,39})\.mp3$/.exec(request.params.file)?.[1];
    if (!session || !name) return notFound(reply);
    const bed = await db2.selectFrom("music_beds").select("storage_key").where("owner_id", "=", session.userId).where("slug", "=", name).where("status", "=", "ready").executeTakeFirst();
    if (!bed) return notFound(reply);
    return reply.header("cache-control", "no-store").redirect(await storage.createDownloadUrl(bed.storage_key, 3600));
  });
  app2.get("/api/settings", async (request) => {
    const session = sessionOf(request);
    const own = session ? (await db2.selectFrom("users").select("settings").where("id", "=", session.userId).executeTakeFirst())?.settings : {};
    return mergedSettings(own ?? {});
  });
  app2.get("/api/projects", async () => []);
  app2.post("/api/projects/:project/shots/:shot/candidates/:index", async (request, reply) => {
    const session = sessionOf(request);
    const params = request.params;
    if (!session || session.project !== params.project) return reply.status(403).send({ error: "Open the preview again from the project page." });
    let body;
    try {
      body = JSON.parse(String(request.body ?? "{}"));
    } catch {
      return reply.status(400).send({ error: "Bad request." });
    }
    const row = await db2.selectFrom("projects").select(["storyboard", "revision", "plan"]).where("id", "=", session.projectId).where("owner_id", "=", session.userId).executeTakeFirst();
    const shots = row?.storyboard.shots;
    const shot = (Array.isArray(shots) ? shots : []).find((entry) => Boolean(entry) && typeof entry === "object" && entry.id === params.shot);
    const index = Number(params.index);
    const found = Array.isArray(shot?.candidates) ? shot.candidates[index] : void 0;
    if (!row || !shot || !found || typeof found !== "object") return reply.status(404).send({ error: "No such shot or candidate." });
    const candidate = found;
    if (body.pick === true) {
      candidate.status = "usable";
      shot.pick = index;
    } else if (typeof body.status === "string" && ["draft", "usable", "rejected"].includes(body.status)) {
      candidate.status = body.status;
      if (body.status !== "usable" && shot.pick === index) delete shot.pick;
    } else {
      return reply.status(400).send({ error: "Status must be draft, usable or rejected." });
    }
    const saved = await db2.transaction().execute(async (trx) => {
      const next = await trx.updateTable("projects").set({ storyboard: json(row.storyboard), revision: row.revision + 1, updated_at: /* @__PURE__ */ new Date() }).where("id", "=", session.projectId).where("revision", "=", row.revision).returning("revision").executeTakeFirst();
      if (next) await trx.insertInto("project_revisions").values({ project_id: session.projectId, revision: next.revision, storyboard: json(row.storyboard), plan: row.plan ? json(row.plan) : null, source: "web" }).execute();
      return next;
    });
    if (!saved) return reply.status(409).send({ error: "The storyboard changed meanwhile. Reload the preview." });
    return { status: candidate.status, pick: shot.pick ?? null };
  });
  app2.get("/style/profile.json", async (request, reply) => {
    const session = sessionOf(request);
    const style = session && (await db2.selectFrom("users").select("style").where("id", "=", session.userId).executeTakeFirst())?.style;
    return style ? reply.header("cache-control", "no-store").send(style) : notFound(reply);
  });
  app2.get("/projects/:project/*", async (request, reply) => {
    const session = sessionOf(request);
    const params = request.params;
    if (!session || session.project !== params.project) return reply.status(403).type("text/plain").send("Open the preview again from the project page.");
    const path = params["*"];
    if (path === "storyboard.json") {
      const row = await db2.selectFrom("projects").select("storyboard").where("id", "=", session.projectId).where("owner_id", "=", session.userId).executeTakeFirst();
      return row ? reply.header("cache-control", "no-store").send(row.storyboard) : notFound(reply);
    }
    const file = await db2.selectFrom("files").select("storage_key").where("project_id", "=", session.projectId).where("path", "=", path).where("status", "=", "ready").executeTakeFirst();
    if (!file) return notFound(reply);
    return reply.header("cache-control", "no-store").redirect(await storage.createDownloadUrl(file.storage_key, 3600));
  });
  app2.get("/library/_thumbs/:file", async (request, reply) => {
    const name = request.params.file;
    if (!/^[a-z0-9][a-z0-9-]{0,39}\.jpg$/.test(name)) return notFound(reply);
    return send(reply, join2(pipelineDir2, "docs/readme/themes", name));
  });
  app2.get("/*", async (request, reply) => {
    let path = request.url.split("?")[0];
    if (path.endsWith("/")) path += "index.html";
    const file = staticFile(path);
    if (!file) return notFound(reply);
    if (path === "/pipeline/draft/index.html" && existsSync(file)) {
      return reply.type(TYPES[".html"]).send(readFileSync(file, "utf8").replace("</head>", "<style>.back{display:none}</style></head>"));
    }
    if (existsSync(file)) return send(reply, file);
    const theme = /^\/library\/themes\/([a-z0-9][a-z0-9-]{1,39})\/(.+)$/.exec(path);
    if (!theme) return notFound(reply);
    const [, slug, rest] = theme;
    const themesDir = join2(pipelineDir2, "library/themes");
    if (existsSync(join2(themesDir, slug))) {
      let current = slug;
      for (let hop = 0; hop < 4; hop++) {
        const parent = parentOf(join2(themesDir, current));
        if (!parent || !/^[^/]+\/pieces\/[^/]+\.js$/.test(rest)) break;
        if (existsSync(join2(themesDir, parent, rest))) return send(reply, join2(themesDir, parent, rest));
        current = parent;
      }
      return notFound(reply);
    }
    const session = sessionOf(request) ?? verifyToken(cookieOf(request, LIBRARY_COOKIE), options.secret);
    const own = session && await db2.selectFrom("themes").select(["id", "title", "extends", "manifest"]).where("owner_id", "=", session.userId).where("slug", "=", slug).executeTakeFirst();
    if (!own || !/^[a-z0-9-]+$/.test(own.extends) || !existsSync(join2(themesDir, own.extends, "theme.json"))) return notFound(reply);
    const parentDir = join2(themesDir, own.extends);
    const readJson = (relative) => existsSync(join2(parentDir, relative)) ? JSON.parse(readFileSync(join2(parentDir, relative), "utf8")) : null;
    if (rest === "theme.json") {
      const base = readJson("theme.json") ?? {};
      const merged = { ...base, id: slug, title: own.title };
      for (const key of ["look", "colors", "frame", "fonts"]) {
        if (own.manifest[key] && typeof own.manifest[key] === "object") merged[key] = { ...base[key], ...own.manifest[key] };
      }
      if (Array.isArray(own.manifest.pieceFonts)) merged.pieceFonts = own.manifest.pieceFonts;
      return reply.header("cache-control", "no-store").send(merged);
    }
    const files = await db2.selectFrom("theme_files").selectAll().where("theme_id", "=", own.id).where("status", "=", "ready").execute();
    const catalogOf = /^([a-z0-9]+)\/catalog\.json$/.exec(rest);
    if (catalogOf) {
      const catalog = readJson(rest) ?? { id: catalogOf[1], items: [] };
      const added = files.filter((file2) => file2.category === catalogOf[1]).flatMap((file2) => {
        const entry = file2.kind === "shader" ? null : themeFileEntry(file2);
        return entry ? [entry] : [];
      });
      catalog.items = [...(catalog.items ?? []).filter((item) => !added.some((entry) => entry.id === item.id)), ...added];
      return reply.header("cache-control", "no-store").send(catalog);
    }
    const ownFile = files.find((file2) => file2.kind !== "shader" && rest === themeFilePath(file2));
    if (ownFile) {
      const upstream = await fetch(await storage.createDownloadUrl(ownFile.storage_key, 300)).catch(() => null);
      if (!upstream?.ok) return notFound(reply);
      return reply.type(TYPES[extname(themeFilePath(ownFile)).toLowerCase()] ?? "application/octet-stream").header("cache-control", "no-store").send(Buffer.from(await upstream.arrayBuffer()));
    }
    return send(reply, join2(parentDir, rest));
  });
  return app2;
}

// src/index.ts
var env = readEnv({
  SUPABASE_DB_POSTGRES_URL: { required: true },
  SUPABASE_DB_URL: { required: true },
  SUPABASE_DB_SECRET_KEY: { required: true },
  PREVIEW_SECRET: { required: true },
  PIPELINE_DIR: { required: false, default: "../../.pipeline" },
  PREVIEW_PORT: { required: false, default: "4200" },
  PREVIEW_HOST: { required: false, default: "0.0.0.0" },
  WEB_URL: { required: false, default: "http://localhost:3000" },
  LOG_LEVEL: { required: false, default: "info" },
  NODE_ENV: { required: false, default: "development" }
});
var pipelineDir = resolve(env.PIPELINE_DIR);
if (!existsSync2(resolve(pipelineDir, "pipeline/draft/index.html"))) {
  console.error(`PIPELINE_DIR (${pipelineDir}) is not a checkout of the pipeline.`);
  process.exit(1);
}
var db = createDb(env.SUPABASE_DB_POSTGRES_URL);
var app = buildPreviewServer({
  db,
  storage: createSupabaseStorage({ url: env.SUPABASE_DB_URL, secretKey: env.SUPABASE_DB_SECRET_KEY }),
  pipelineDir,
  secret: env.PREVIEW_SECRET,
  webOrigins: env.WEB_URL.split(",").map((origin) => origin.trim()),
  logLevel: env.LOG_LEVEL,
  isDev: env.NODE_ENV === "development"
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => void app.close().then(() => db.destroy()).then(() => process.exit(0)));
}
await app.listen({ port: Number(env.PREVIEW_PORT), host: env.PREVIEW_HOST });
//# sourceMappingURL=index.js.map