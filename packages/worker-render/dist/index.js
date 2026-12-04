// ../db/src/client.ts
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
var createDbFromDialect = (dialect) => new Kysely({ dialect });
function createDb(connectionString) {
  return createDbFromDialect(new PostgresDialect({ pool: new pg.Pool({ connectionString, max: 10 }) }));
}
var json = (value) => JSON.stringify(value);

// ../queue/src/index.ts
import { Queue, Worker } from "bullmq";
var RENDER_QUEUE = "render";
function connectionFrom(redisUrl) {
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || void 0,
    password: url.password ? decodeURIComponent(url.password) : void 0,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) : void 0,
    tls: url.protocol === "rediss:" ? {} : void 0,
    // BullMQ blocks on Redis while it waits for work, so commands must not time out.
    maxRetriesPerRequest: null
  };
}
function createJobWorker(redisUrl, queue, processor, options = {}) {
  return new Worker(queue, processor, {
    connection: connectionFrom(redisUrl),
    concurrency: options.concurrency ?? 1,
    // A render keeps the event loop free (it runs in child processes), but be generous.
    lockDuration: options.lockDurationMs ?? 12e4
  });
}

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

// ../shared/src/public-url.ts
import { lookup } from "dns/promises";
import { isIP } from "net";
function isPrivateAddress(address) {
  const version = isIP(address);
  if (version === 4) {
    const [a, b] = address.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || a === 100 && b >= 64 && b <= 127 || // carrier-grade NAT
    a === 169 && b === 254 || // link-local, where cloud metadata services live
    a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 198 && (b === 18 || b === 19);
  }
  if (version === 6) {
    const lower = address.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
    if (mapped) return isPrivateAddress(mapped[1]);
    return lower === "::" || lower === "::1" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb") || lower.startsWith("::ffff:");
  }
  return true;
}

// ../shared/src/secret-box.ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
function keyFrom(encoded) {
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("SECRETS_KEY must be 32 bytes, base64-encoded (openssl rand -base64 32).");
  return key;
}
function openSecret(sealed, encodedKey) {
  const [version, iv, tag, body] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !body) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", keyFrom(encodedKey), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// ../shared/src/theme-files.ts
var PYTHON_THEME_KINDS = ["effects", "transitions"];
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
function themeFileEntries(file) {
  if (file.kind === "effects" || file.kind === "transitions") {
    const items = Array.isArray(file.meta?.items) ? file.meta.items : [];
    return items.filter((item) => typeof item.id === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(item.id)).map((item) => ({ id: item.id, name: typeof item.name === "string" ? item.name : String(item.id).replace(/_/g, " "), group: "Yours", description: typeof item.description === "string" ? item.description : "" }));
  }
  const entry = themeFileEntry(file);
  return entry ? [entry] : [];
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

// ../storage/src/types.ts
var storageKey = (ownerId, projectId, path) => `users/${ownerId}/projects/${projectId}/${path}`;

// src/index.ts
import { existsSync as existsSync3, readFileSync } from "fs";
import { resolve } from "path";
import pino from "pino";

// src/egress-proxy.ts
import { lookup as dnsLookup } from "dns/promises";
import { createServer, request as httpRequest } from "http";
import { connect, isIP as isIP2 } from "net";
var defaultResolve = async (host) => isIP2(host) ? [host] : (await dnsLookup(host, { all: true })).map((entry) => entry.address);
async function publicAddress(host, port, resolve2, allow) {
  if (port !== 80 && port !== 443) return null;
  try {
    const addresses = await resolve2(host.replace(/^\[|\]$/g, ""));
    return addresses.length > 0 && addresses.every(allow) ? addresses[0] : null;
  } catch {
    return null;
  }
}
async function startEgressProxy(options = {}) {
  const resolve2 = options.resolve ?? defaultResolve;
  const allow = options.isPublic ?? ((address) => !isPrivateAddress(address));
  const check = (host, port2) => publicAddress(host, options.allowPorts?.includes(port2) ? 443 : port2, resolve2, allow);
  const server = createServer((clientRequest, clientResponse) => {
    let target;
    try {
      target = new URL(clientRequest.url ?? "");
    } catch {
      return void clientResponse.writeHead(400).end();
    }
    if (target.protocol !== "http:") return void clientResponse.writeHead(400).end();
    const port2 = Number(target.port || 80);
    void check(target.hostname, port2).then((address) => {
      if (!address) return void clientResponse.writeHead(403, { "content-type": "text/plain" }).end("Blocked: not a public address.");
      const headers = { ...clientRequest.headers };
      delete headers["proxy-connection"];
      const upstream = httpRequest({ host: address, port: port2, method: clientRequest.method, path: `${target.pathname}${target.search}`, headers: { ...headers, host: target.host } }, (response) => {
        clientResponse.writeHead(response.statusCode ?? 502, response.headers);
        response.pipe(clientResponse);
      });
      upstream.on("error", () => clientResponse.headersSent || clientResponse.writeHead(502).end());
      clientRequest.pipe(upstream);
    });
  });
  server.on("connect", (request, socket) => {
    const [host = "", portText = "443"] = (request.url ?? "").split(/:(?=\d+$)/);
    socket.on("error", () => void 0);
    void check(host, Number(portText)).then((address) => {
      if (!address) return void socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      const upstream = connect(Number(portText), address, () => {
        socket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        upstream.pipe(socket);
        socket.pipe(upstream);
      });
      upstream.on("error", () => socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n"));
      socket.on("close", () => upstream.destroy());
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((done) => {
      server.closeAllConnections();
      server.close(() => done());
    })
  };
}

// src/run-command.ts
import { spawn } from "child_process";
import { join as join2 } from "path";
var PASSED = ["PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "TZ", "CHROME_PATH", "CHROME_BIN", "CHROME_SANDBOX", "DISPLAY", "XAUTHORITY", "UV_CACHE_DIR", "XDG_CACHE_HOME"];
function pipelineEnv(source = process.env) {
  const env2 = {};
  for (const [name, value] of Object.entries(source)) {
    if (value !== void 0 && (PASSED.includes(name) || name.startsWith("CONTENTSKILLS_"))) env2[name] = value;
  }
  return env2;
}
var runPipelineCommand = (command, { pipelineDir: pipelineDir2, onOutput, env: env2, timeoutMs }) => new Promise((resolve2, reject) => {
  const child = spawn(process.execPath, [join2(pipelineDir2, "pipeline", command.script), ...command.args], {
    cwd: pipelineDir2,
    env: { ...pipelineEnv(), ...env2 },
    stdio: ["ignore", "pipe", "pipe"],
    // Its own process group, so a stuck render can be stopped together with the browsers and encoders it started.
    detached: true
  });
  const timer = timeoutMs ? setTimeout(() => {
    onOutput(`
Stopped: the job ran for more than ${Math.round(timeoutMs / 6e4)} minutes.
`);
    try {
      if (child.pid) process.kill(-child.pid, "SIGKILL");
    } catch {
      child.kill("SIGKILL");
    }
  }, timeoutMs) : null;
  child.on("close", () => timer && clearTimeout(timer));
  child.stdout.on("data", (chunk) => onOutput(chunk.toString("utf8")));
  child.stderr.on("data", (chunk) => onOutput(chunk.toString("utf8")));
  child.on("error", reject);
  child.on("close", (code) => resolve2(code ?? 1));
});

// src/run-job.ts
import { existsSync as existsSync2 } from "fs";
import { copyFile as copyFile2, cp as cp2, readdir as readdir3, readFile as readFile4, rename as rename2, rm as rm4, writeFile as writeFile4 } from "fs/promises";
import { join as join5 } from "path";

// src/carousel.ts
import { mkdtemp, readdir, rm as rm2, stat as stat2 } from "fs/promises";
import { tmpdir } from "os";
import { join as join3 } from "path";
var TEXT = /^(references|raw-videos|style|weeks)(\/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){0,4}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,76}\.json$/;
var FOLDER = /^(weeks|style)(\/[A-Za-z0-9_][A-Za-z0-9_-]{0,80}){1,4}$/;
var SCRIPT = "../skills/personal-brand-os/scripts/render-carousel.mjs";
async function runCarouselJob(deps2, job, finish) {
  const { db: db2, storage } = deps2;
  const input = job.input;
  if (typeof input.style !== "string" || typeof input.slides !== "string" || typeof input.out !== "string" || !TEXT.test(input.style) || !TEXT.test(input.slides) || !FOLDER.test(input.out)) {
    return void await finish("failed", { error: "This carousel job names a file outside the brand workspace." });
  }
  const out = input.out;
  const keyOf = async (path) => (await db2.selectFrom("brand_files").select("storage_key").where("owner_id", "=", job.owner_id).where("path", "=", path).where("status", "=", "ready").executeTakeFirst())?.storage_key ?? null;
  const [styleKey, slidesKey] = [await keyOf(input.style), await keyOf(input.slides)];
  if (!styleKey || !slidesKey) return void await finish("failed", { error: `There is no file at ${styleKey ? input.slides : input.style} in the brand workspace any more.` });
  const scratch = await mkdtemp(join3(tmpdir(), "contentskills-carousel-"));
  let output = "";
  const beat = setInterval(() => void db2.updateTable("jobs").set({ heartbeat_at: /* @__PURE__ */ new Date() }).where("id", "=", job.id).execute().catch(() => void 0), 1e4);
  try {
    await db2.updateTable("jobs").set({ step: "Drawing the slides" }).where("id", "=", job.id).execute();
    await storage.downloadTo(styleKey, join3(scratch, "style.json"));
    await storage.downloadTo(slidesKey, join3(scratch, "slides.json"));
    const made = join3(scratch, "out");
    const exitCode = await deps2.runCommand(
      { label: "Drawing the slides", script: SCRIPT, args: ["--style", join3(scratch, "style.json"), "--slides", join3(scratch, "slides.json"), "--out", made] },
      { pipelineDir: deps2.pipelineDir, timeoutMs: deps2.commandTimeoutMs, onOutput: (chunk) => output += chunk }
    );
    const log2 = output.split(`${scratch}/`).join("").split(`${deps2.pipelineDir}/`).join("").slice(-6e3);
    const names = (await readdir(made).catch(() => [])).filter((name) => /^slide-\d{2,3}\.png$/.test(name)).sort();
    if (exitCode !== 0 || names.length === 0) {
      return void await finish("failed", { log: log2, error: log2.trim().split("\n").slice(-6).join("\n") || "No slides were drawn." });
    }
    const paths = [];
    for (const name of names) {
      const path = `${out}/${name}`;
      const key = `users/${job.owner_id}/brand/${path}`;
      const file = join3(made, name);
      await storage.uploadFrom(key, file, "image/png");
      const values = { status: "ready", bytes: (await stat2(file)).size };
      await db2.insertInto("brand_files").values({ owner_id: job.owner_id, path, storage_key: key, content_type: "image/png", ...values }).onConflict((conflict) => conflict.columns(["owner_id", "path"]).doUpdateSet({ ...values, updated_at: /* @__PURE__ */ new Date() })).execute();
      paths.push(path);
    }
    const before = await db2.selectFrom("brand_files").select(["id", "path", "storage_key"]).where("owner_id", "=", job.owner_id).where("path", "like", `${out.replace(/[\\%_]/g, "\\$&")}/slide-%`).execute();
    const stale = before.filter((row) => /\/slide-\d+\.png$/.test(row.path) && row.path.slice(0, row.path.lastIndexOf("/")) === out && !paths.includes(row.path));
    if (stale.length > 0) {
      await storage.remove(stale.map((row) => row.storage_key));
      await db2.deleteFrom("brand_files").where("owner_id", "=", job.owner_id).where("id", "in", stale.map((row) => row.id)).execute();
    }
    await finish("succeeded", { files: paths, log: log2 });
    deps2.log.info({ jobId: job.id, kind: job.kind, files: paths.length }, "job finished");
  } catch (error) {
    deps2.log.error({ err: error, jobId: job.id }, "carousel job crashed");
    await finish("failed", { error: "The carousel could not be drawn. Try again; if it keeps failing, the service has a problem." });
  } finally {
    clearInterval(beat);
    await rm2(scratch, { recursive: true, force: true }).catch(() => void 0);
  }
}

// src/commands.ts
var SPEC_FILE = "template-spec.json";
var STYLE_REFERENCE = "measured";
var TRIAL_SCRIPT = "trial-script.txt";
function commandsFor(kind, context) {
  const { project } = context;
  const inProject = (path) => `projects/${project}/${path}`;
  const flag = (name, value) => typeof value === "number" && Number.isFinite(value) ? [name, String(value)] : [];
  const names = (name, value) => Array.isArray(value) && value.length > 0 && value.every((entry) => typeof entry === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$/.test(entry)) ? [name, value.join(",")] : [];
  switch (kind) {
    case "stills":
      return [{ label: "Drawing a still of each shot", script: "stills.mjs", args: [project] }];
    case "sketch":
      return [{ label: "Drawing the storyboard sheet", script: "sketch.mjs", args: [project, ...flag("--cols", context.input.cols)] }];
    case "make":
      return [{ label: context.input.scale === 0.5 ? "Making a draft of the video" : "Making the video", script: "make.mjs", args: [project, ...context.input.scale === 0.5 ? ["--scale", "0.5"] : [], ...context.input.qaWarn === true ? ["--qa-warn"] : [], ...context.input.noCache === true ? ["--no-cache"] : []] }];
    case "example":
      return [];
    case "carousel":
      return [];
    case "lean":
      return [{ label: "Making a quick draft", script: "lean-make.mjs", args: [project, ...context.input.scale === 0.5 ? ["--scale", "0.5"] : [], ...flag("--from", context.input.from), ...flag("--to", context.input.to), ...context.input.noSound === true ? ["--no-sound"] : []] }];
    case "combine":
      return [{ label: "Combining the video", script: "combine.mjs", args: [project, "--scale", context.input.scale === 0.5 ? "0.5" : "1", ...context.input.partial === true ? ["--partial"] : [], ...context.input.all === true ? ["--all"] : [], ...context.input.noCache === true ? ["--no-cache"] : []] }];
    case "trial":
      return [{ label: "Writing a trial storyboard", script: "theme-test.mjs", args: [String(context.input.theme), ...Array.isArray(context.input.script) ? ["--script", inProject(TRIAL_SCRIPT)] : []] }];
    case "transcribe":
      return [{ label: "Transcribing", script: "transcribe.mjs", args: [inProject(String(context.input.file)), inProject(context.input.replaceWords === true ? "words.json" : `transcript-${String(context.input.file).split("/").pop().replace(/\.[^.]+$/, "")}.json`)] }];
    case "qa":
      return [{ label: context.input.preview === true ? "Quality check (preview)" : "Quality check", script: "qa.mjs", args: [project, ...context.input.preview === true ? ["--preview"] : []] }];
    case "pace":
      return [{ label: "Measuring the pacing", script: "py.mjs", args: ["pipeline/pace.py", inProject(String(context.input.file))] }];
    case "cut": {
      const { raw, list, drop, keep, relevel } = context.input;
      const dials = [...flag("--gap", context.input.gap), ...flag("--pad-end", context.input.padEnd), ...flag("--pad-in", context.input.padIn), ...flag("--pad-out", context.input.padOut), ...flag("--tight", context.input.tight), ...flag("--lufs", context.input.lufs)];
      if (relevel) return [{ label: "Levelling the sound of the cut", script: "cut.mjs", args: [project, "--relevel", ...flag("--lufs", context.input.lufs)] }];
      return [
        {
          label: list ? "Listing what would be cut" : "Cutting the take",
          script: "cut.mjs",
          args: [project, inProject(raw), ...list ? ["--list"] : [], ...dials, ...drop ? ["--drop", drop] : [], ...keep ? ["--keep", keep] : []]
        }
      ];
    }
    case "preview":
      return [{ label: `Previewing section ${String(context.input.section)}`, script: "make.mjs", args: [project, "--section", String(context.input.section), ...context.input.scale === 1 ? ["--scale", "1"] : []] }];
    case "frames": {
      const { mode = "scenes", seconds = [] } = context.input;
      const extra = [...context.input.scale === 0.5 ? ["--scale", "0.5"] : [], ...context.input.noCheck === true ? ["--no-check"] : []];
      const args = mode === "strip" ? ["--strip"] : mode === "moments" ? [...seconds.map(String), "--sheet", ...extra] : mode === "run" ? [...flag("--from", context.input.from), ...flag("--to", context.input.to), ...flag("--fps", context.input.fps ?? 6), ...extra] : ["--scenes"];
      return [{ label: mode === "strip" ? "Drawing the whole video at a glance" : "Drawing the scenes", script: "frames.mjs", args: [project, ...args] }];
    }
    case "footage":
      if (context.input.uncut === true) {
        return [{ label: "Preparing the footage", script: "footage.mjs", args: [project, inProject(String(context.input.video)), ...context.theme && /^[a-z0-9][a-z0-9-]{0,39}$/.test(context.theme) ? ["--theme", context.theme] : [], "--uncut"] }];
      }
      return [
        {
          label: "Preparing the footage",
          script: "footage.mjs",
          args: [project, inProject("edit/clean.mp4"), inProject("edit/words.json"), ...context.theme && /^[a-z0-9][a-z0-9-]{0,39}$/.test(context.theme) ? ["--theme", context.theme] : []]
        }
      ];
    case "patch": {
      const { section, label, marks } = context.input;
      return [
        {
          label: `Re-making section ${section}`,
          script: "patch.mjs",
          args: [project, section, ...label ? ["--label", label] : [], ...marks?.length ? ["--marks", marks.join(",")] : [], ...context.input.noCache === true ? ["--no-cache"] : []]
        }
      ];
    }
    case "undo":
      return [{ label: "Undoing the change", script: "undo.mjs", args: [project, String(context.input.change ?? "last")] }];
    case "trim": {
      const cuts = context.input.cuts.map((cut) => `${cut.start}-${cut.end}`).join(",");
      return [{ label: "Trimming the video", script: "trim.mjs", args: [project, "--cut", cuts] }];
    }
    case "voice":
      if (context.input.listElevenLabs === true) return [{ label: "Listing ElevenLabs voices", script: "voice.mjs", args: ["--list-elevenlabs"] }];
      return context.input.recording ? [
        {
          label: context.input.list === true ? "Listing how the recording fits the script" : "Cutting the recording to the script",
          script: "voice.mjs",
          args: [project, "--from", inProject(String(context.input.recording)), ...names("--shot", context.input.shots), ...names("--accept", context.input.accept), ...context.input.list === true ? ["--list"] : []]
        }
      ] : [{ label: "Narrating", script: "voice.mjs", args: [project] }];
    case "clip": {
      const { url, source, quotes, selector, width, wait, maxHeight } = context.input;
      const number = (flag2, value) => typeof value === "number" ? [flag2, String(value)] : [];
      return [
        {
          label: "Capturing the page",
          script: "clip.mjs",
          args: [project, url, ...source ? ["--name", source] : [], ...selector ? ["--selector", selector] : [], ...number("--width", width), ...number("--wait", wait), ...number("--max-height", maxHeight), ...flag("--scale", context.input.density), ...(quotes ?? []).flatMap((quote) => ["--quote", quote])]
        }
      ];
    }
    case "style":
      return [{ label: "Measuring the reel", script: "style.mjs", args: ["from", context.input.reel ? inProject(String(context.input.reel)) : String(context.input.url), "--name", STYLE_REFERENCE] }];
    case "template":
      return [{ label: "Building from the template", script: "template.mjs", args: [String(context.input.template), inProject(SPEC_FILE), project] }];
  }
}

// src/workspace.ts
import { createHash } from "crypto";
import { cp, mkdir as mkdir4, readdir as readdir2, readFile as readFile3, rename, rm as rm3, stat as stat3, writeFile as writeFile3 } from "fs/promises";
import { existsSync } from "fs";
import { dirname as dirname4, extname, join as join4 } from "path";
var TYPES = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".json": "application/json",
  ".html": "text/html",
  ".log": "text/plain",
  ".md": "text/markdown",
  ".txt": "text/plain"
};
var SHADER_DIR = "custom";
var SHADER_LOADER = `
# --- added by the hosted worker: the theme owner's own shader transitions ---
import pathlib as _pathlib
PIXEL = dict(globals().get('PIXEL', {}))
for _file in sorted((_pathlib.Path(__file__).parent / '${SHADER_DIR}').glob('*.glsl')):
    PIXEL[_file.stem] = globals().get('HELPERS', '') + _file.read_text()
`;
var AUTHORED = /* @__PURE__ */ new Set(["storyboard.json", "approval.json", "review.json", SPEC_FILE, TRIAL_SCRIPT]);
var skip = (path) => path.split("/").some((part) => part.startsWith(".")) || path.startsWith("out/jobs/");
var stamp = async (file) => {
  const info = await stat3(file);
  return `${info.size}:${Math.round(info.mtimeMs)}`;
};
async function walk(dir, prefix = "") {
  const out = [];
  for (const entry of await readdir2(dir, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (skip(path)) continue;
    if (entry.isDirectory()) out.push(...await walk(join4(dir, entry.name), path));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}
var RESERVED = /* @__PURE__ */ new Set(["storyboard.json", "approval.json", "review.json", SPEC_FILE, "faces.json", "words.json", "final.json", "archived.json", "template.json"]);
var planPath = (storyboard) => typeof storyboard.plan === "string" && /^[a-z0-9-]{1,40}\.json$/.test(storyboard.plan) && !RESERVED.has(storyboard.plan) ? storyboard.plan : "plan.json";
var THEME_NAME = /^(ui\/)?[a-z0-9][a-z0-9-]{0,39}$/;
var badThemeName = (storyboard) => [...themesNamed(storyboard)].find((name) => !THEME_NAME.test(name)) ?? null;
async function sweep(deps2) {
  const projects = join4(deps2.pipelineDir, "projects");
  if (existsSync(projects)) for (const name of await readdir2(projects)) await rm3(join4(projects, name), { recursive: true, force: true });
  const themes = join4(deps2.pipelineDir, "library/themes");
  if (existsSync(themes)) {
    const builtin = await listedThemes(deps2.pipelineDir) ?? deps2.builtinThemes;
    for (const entry of await readdir2(themes, { withFileTypes: true })) {
      if (entry.isDirectory() && !builtin.has(entry.name)) await rm3(join4(themes, entry.name), { recursive: true, force: true });
    }
  }
  await rm3(join4(deps2.pipelineDir, "style/profile.json"), { force: true });
  await rm3(join4(deps2.pipelineDir, "style/references"), { recursive: true, force: true });
  await mkdir4(join4(deps2.pipelineDir, "style/references"), { recursive: true });
  if (deps2.musicCatalog !== void 0) {
    const musicDir = join4(deps2.pipelineDir, "library/_shared/music");
    if (existsSync(musicDir)) {
      const listed = new Set((JSON.parse(deps2.musicCatalog).items ?? []).map((item) => item.file));
      for (const name of await readdir2(musicDir)) if (name !== "catalog.json" && !listed.has(name)) await rm3(join4(musicDir, name), { force: true });
      await writeFile3(join4(musicDir, "catalog.json"), deps2.musicCatalog);
    }
  }
}
async function listedThemes(pipelineDir2) {
  try {
    const index = JSON.parse(await readFile3(join4(pipelineDir2, "library/themes/index.json"), "utf8"));
    return Array.isArray(index) && index.every((name) => typeof name === "string") ? new Set(index) : null;
  } catch {
    return null;
  }
}
async function builtinThemesOf(pipelineDir2) {
  const listed = await listedThemes(pipelineDir2);
  if (listed) return listed;
  const themes = join4(pipelineDir2, "library/themes");
  return new Set(existsSync(themes) ? (await readdir2(themes, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : []);
}
function themesNamed(value, found = /* @__PURE__ */ new Set()) {
  if (Array.isArray(value)) for (const item of value) themesNamed(item, found);
  else if (value && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      if (key === "theme" && typeof inner === "string") found.add(inner);
      else themesNamed(inner, found);
    }
  }
  return found;
}
async function materialiseThemes(deps2, ownerId, storyboard, made) {
  const themesDir = join4(deps2.pipelineDir, "library/themes");
  const wanted = [...themesNamed(storyboard)].filter((slug) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(slug) && !existsSync(join4(themesDir, slug)));
  if (wanted.length === 0) return;
  const rows = await deps2.db.selectFrom("themes").select(["id", "slug", "title", "extends", "manifest"]).where("owner_id", "=", ownerId).where("slug", "in", wanted).execute();
  for (const row of rows) {
    const parentDir = join4(themesDir, row.extends);
    if (!/^[a-z0-9-]+$/.test(row.extends) || !existsSync(join4(parentDir, "theme.json"))) continue;
    const dir = join4(themesDir, row.slug);
    made.push(dir);
    await writeThemeFolder(deps2, row, parentDir, dir);
  }
}
async function writeThemeFolder(deps2, row, parentDir, dir) {
  await cp(parentDir, dir, { recursive: true });
  const base = JSON.parse(await readFile3(join4(parentDir, "theme.json"), "utf8"));
  const own = row.manifest;
  const merged = { ...base, id: row.slug, title: row.title };
  for (const key of ["look", "colors", "frame", "fonts"]) {
    if (own[key] && typeof own[key] === "object") merged[key] = { ...base[key], ...own[key] };
  }
  if (Array.isArray(own.pieceFonts)) merged.pieceFonts = own.pieceFonts;
  await writeFile3(join4(dir, "theme.json"), `${JSON.stringify(merged, null, 2)}
`);
  const ownFiles = await deps2.db.selectFrom("theme_files").selectAll().where("theme_id", "=", row.id).where("status", "=", "ready").execute();
  for (const file of ownFiles) {
    if (PYTHON_THEME_KINDS.includes(file.kind) && deps2.allowThemePython !== true) continue;
    const size = await deps2.storage.size(file.storage_key);
    if (size === null || size > THEME_FILE_LIMITS[file.kind]) continue;
    const categoryDir = join4(dir, file.category);
    const target = join4(dir, themeFilePath(file, SHADER_DIR));
    await mkdir4(dirname4(target), { recursive: true });
    await deps2.storage.downloadTo(file.storage_key, target);
    const entries = themeFileEntries(file);
    if (entries.length === 0) continue;
    const catalogFile = join4(categoryDir, "catalog.json");
    const catalog = existsSync(catalogFile) ? JSON.parse(await readFile3(catalogFile, "utf8")) : { id: file.category, title: file.category, items: [] };
    catalog.items = [...(catalog.items ?? []).filter((item) => !entries.some((entry) => entry.id === item.id)), ...entries];
    await writeFile3(catalogFile, `${JSON.stringify(catalog, null, 1)}
`);
  }
  if (ownFiles.some((file) => file.kind === "shader")) {
    const engineFile = join4(dir, "transitions/theme_transitions.py");
    const existing = existsSync(engineFile) ? await readFile3(engineFile, "utf8") : "";
    await mkdir4(dirname4(engineFile), { recursive: true });
    await writeFile3(engineFile, `${existing}
${SHADER_LOADER}`);
  }
}
async function prepare(deps2, project, extras, partial) {
  const { dir } = partial;
  await rm3(dir, { recursive: true, force: true });
  await mkdir4(dir, { recursive: true });
  const files = await deps2.db.selectFrom("files").select(["path", "storage_key"]).where("project_id", "=", project.id).where("status", "=", "ready").execute();
  const queue = files.filter((file) => !AUTHORED.has(file.path) && !skip(file.path));
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let file = queue.pop(); file; file = queue.pop()) await deps2.storage.downloadTo(file.storage_key, join4(dir, file.path));
    })
  );
  const blank = Object.keys(project.storyboard).length === 0;
  const storyboardText = blank ? "" : `${JSON.stringify(project.storyboard, null, 1)}
`;
  if (!blank) await writeFile3(join4(dir, "storyboard.json"), storyboardText);
  if (project.plan) await writeFile3(join4(dir, planPath(project.storyboard)), `${JSON.stringify(project.plan, null, 1)}
`);
  if (project.approved) {
    const fingerprint = createHash("sha256").update(storyboardText).digest("hex");
    await writeFile3(join4(dir, "approval.json"), `${JSON.stringify({ storyboard: fingerprint, via: "web app", at: (/* @__PURE__ */ new Date()).toISOString() })}
`);
  }
  const cached = join4(deps2.cacheDir, project.id);
  if (existsSync(cached)) await rename(cached, join4(dir, ".cache")).catch(() => void 0);
  const marks = await deps2.db.selectFrom("review_marks").selectAll().where("project_id", "=", project.id).orderBy("number").execute();
  const reviewText = `${JSON.stringify(
    {
      project: project.name,
      lastId: Math.max(0, ...marks.map((mark) => mark.number)),
      marks: marks.map((mark) => ({
        id: `m${mark.number}`,
        ref: mark.ref,
        section: mark.section,
        start: mark.start_seconds,
        end: mark.end_seconds,
        kind: mark.kind,
        status: mark.status,
        note: mark.note,
        reply: mark.reply,
        video: "cut.mp4",
        stage: mark.stage,
        ...Array.isArray(mark.shots) && mark.shots.length ? { shots: mark.shots } : {},
        created: new Date(mark.created_at).toISOString(),
        updated: new Date(mark.updated_at).toISOString()
      }))
    },
    null,
    2
  )}
`;
  await writeFile3(join4(dir, "review.json"), reviewText);
  if (extras.spec) await writeFile3(join4(dir, SPEC_FILE), JSON.stringify(extras.spec));
  if (extras.trialScript) await writeFile3(join4(dir, TRIAL_SCRIPT), `${extras.trialScript.join("\n")}
`);
  const settingsFile = join4(deps2.pipelineDir, "projects", `.settings-${project.id}.json`);
  await writeFile3(settingsFile, JSON.stringify(extras.settings));
  partial.extraFiles.push(settingsFile);
  const styleFile = join4(deps2.pipelineDir, "style/profile.json");
  await rm3(styleFile, { force: true });
  if (extras.style) {
    await mkdir4(dirname4(styleFile), { recursive: true });
    await writeFile3(styleFile, JSON.stringify(extras.style));
    partial.extraFiles.push(styleFile);
  }
  const named = project.storyboard.style;
  if (typeof named === "string" && named !== "profile" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(named)) {
    const reference = await deps2.db.selectFrom("user_styles").select("style").where("owner_id", "=", project.ownerId).where("name", "=", named).executeTakeFirst();
    if (reference) {
      const file = join4(deps2.pipelineDir, "style/references", named, "style.json");
      await mkdir4(dirname4(file), { recursive: true });
      await writeFile3(file, JSON.stringify(reference.style));
      partial.extraFiles.push(file);
    }
  }
  const before = /* @__PURE__ */ new Map();
  for (const path of await walk(dir)) before.set(path, await stamp(join4(dir, path)));
  const bedName = project.storyboard.music?.name;
  if (typeof bedName === "string" && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(bedName)) {
    const bed = await deps2.db.selectFrom("music_beds").selectAll().where("owner_id", "=", project.ownerId).where("slug", "=", bedName).where("status", "=", "ready").executeTakeFirst();
    const musicDir = join4(deps2.pipelineDir, "library/_shared/music");
    const catalogFile = join4(musicDir, "catalog.json");
    if (bed && existsSync(catalogFile)) {
      const original = await readFile3(catalogFile, "utf8");
      const catalog = JSON.parse(original);
      if (!(catalog.items ?? []).some((item) => item.id === bed.slug)) {
        const fileName = `${bed.slug}.mp3`;
        const file = join4(musicDir, fileName);
        await deps2.storage.downloadTo(bed.storage_key, file);
        partial.extraFiles.push(file);
        partial.restore.push({ file: catalogFile, text: original });
        catalog.items = [...catalog.items ?? [], { id: bed.slug, file: fileName, ...bed.seconds ? { seconds: bed.seconds } : {}, ...bed.beat_at !== null ? { beatAt: bed.beat_at } : {}, ...bed.mood ? { mood: bed.mood } : {} }];
        await writeFile3(catalogFile, `${JSON.stringify(catalog, null, 1)}
`);
      }
    }
  }
  Object.assign(partial, { before, storyboardText, reviewText, env: { CONTENTSKILLS_SETTINGS: settingsFile } });
  await materialiseThemes(deps2, project.ownerId, project.storyboard, partial.themeDirs);
  return partial;
}
async function prepareWorkspace(deps2, project, extras = { settings: {}, style: null }) {
  const partial = { dir: join4(deps2.pipelineDir, "projects", project.name), before: /* @__PURE__ */ new Map(), themeDirs: [], storyboardText: "", reviewText: "", extraFiles: [], restore: [], env: {} };
  try {
    return await prepare(deps2, project, extras, partial);
  } catch (error) {
    await disposeWorkspace(deps2, project.id, partial).catch(() => void 0);
    throw error;
  }
}
async function collectOutputs(deps2, project, workspace) {
  const changed = [];
  const authored = /* @__PURE__ */ new Set([...AUTHORED, planPath(project.storyboard)]);
  for (const path of await walk(workspace.dir)) {
    if (authored.has(path)) continue;
    const file = join4(workspace.dir, path);
    if (workspace.before.get(path) === await stamp(file)) continue;
    const key = storageKey(project.ownerId, project.id, path);
    const contentType = TYPES[extname(path).toLowerCase()] ?? "application/octet-stream";
    await deps2.storage.uploadFrom(key, file, contentType);
    const { size } = await stat3(file);
    await deps2.db.insertInto("files").values({ owner_id: project.ownerId, project_id: project.id, path, role: "output", storage_key: key, content_type: contentType, bytes: size, status: "ready" }).onConflict((conflict) => conflict.columns(["project_id", "path"]).doUpdateSet({ content_type: contentType, bytes: size, status: "ready", updated_at: /* @__PURE__ */ new Date() })).execute();
    changed.push(path);
  }
  return changed.sort();
}
async function changedStoryboard(workspace) {
  try {
    const text = await readFile3(join4(workspace.dir, "storyboard.json"), "utf8");
    if (text === workspace.storyboardText) return null;
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
async function syncReview(deps2, projectId, workspace) {
  let text;
  try {
    text = await readFile3(join4(workspace.dir, "review.json"), "utf8");
  } catch {
    return;
  }
  if (text === workspace.reviewText) return;
  let marks;
  try {
    marks = JSON.parse(text).marks;
  } catch {
    return;
  }
  if (!Array.isArray(marks)) return;
  for (const mark of marks) {
    const number = Number(/^m(\d+)$/.exec(String(mark?.id))?.[1]);
    const { start, end, status, reply } = mark ?? {};
    if (!number || typeof start !== "number" || typeof end !== "number" || !(end > start)) continue;
    await deps2.db.updateTable("review_marks").set({
      start_seconds: start,
      end_seconds: end,
      ...status === "open" || status === "in-progress" || status === "done" ? { status } : {},
      ...typeof reply === "string" ? { reply: reply.slice(0, 4e3) } : {}
    }).where("project_id", "=", projectId).where("number", "=", number).execute();
  }
}
var MAX_CACHED_PROJECTS = 8;
async function disposeWorkspace(deps2, projectId, workspace) {
  const cache = join4(workspace.dir, ".cache");
  if (existsSync(cache)) {
    const target = join4(deps2.cacheDir, projectId);
    await mkdir4(dirname4(target), { recursive: true });
    await rm3(target, { recursive: true, force: true });
    await rename(cache, target).catch(() => void 0);
    const kept = await Promise.all((await readdir2(deps2.cacheDir)).map(async (name) => ({ name, at: (await stat3(join4(deps2.cacheDir, name))).mtimeMs })));
    for (const old of kept.sort((a, b) => b.at - a.at).slice(MAX_CACHED_PROJECTS)) await rm3(join4(deps2.cacheDir, old.name), { recursive: true, force: true });
  }
  await rm3(workspace.dir, { recursive: true, force: true });
  for (const dir of workspace.themeDirs) await rm3(dir, { recursive: true, force: true });
  for (const file of workspace.extraFiles) await rm3(file, { force: true });
  for (const { file, text } of workspace.restore) await writeFile3(file, text);
}

// src/run-job.ts
var LOG_TAIL = 8e3;
var tidy = (text, pipelineDir2, project) => text.split(`${pipelineDir2}/projects/${project}/`).join("").split(`${pipelineDir2}/`).join("");
async function runJob(deps2, jobId) {
  const { db: db2 } = deps2;
  let job;
  try {
    job = await db2.updateTable("jobs").set({ status: "running", started_at: /* @__PURE__ */ new Date(), heartbeat_at: /* @__PURE__ */ new Date(), step: "Getting the project ready" }).where("id", "=", jobId).where("status", "=", "queued").where((eb) => eb.or([eb("project_id", "is", null), eb.not(eb.exists(eb.selectFrom("jobs as other").select("other.id").whereRef("other.project_id", "=", "jobs.project_id").where("other.status", "=", "running")))])).returningAll().executeTakeFirst();
  } catch (error) {
    if (error.code === "23505") return;
    throw error;
  }
  if (!job) return;
  try {
    await runClaimed(deps2, job);
  } finally {
    if (job.project_id) {
      const next = await db2.selectFrom("jobs").select("id").where("project_id", "=", job.project_id).where("status", "=", "queued").orderBy("created_at").limit(1).executeTakeFirst().catch(() => void 0);
      if (next) await runJob(deps2, next.id);
    }
  }
}
async function runClaimed(deps2, job) {
  const { db: db2 } = deps2;
  const jobId = job.id;
  const finish = (status, fields) => db2.updateTable("jobs").set({ status, finished_at: /* @__PURE__ */ new Date(), step: null, error: fields.error ?? null, result: json({ files: fields.files ?? [] }), ...fields.log === void 0 ? {} : { log: fields.log } }).where("id", "=", jobId).execute();
  if (job.kind === "carousel") return runCarouselJob(deps2, job, finish);
  if (!job.project_id) return void await finish("failed", { error: "This job has no project." });
  const row = await db2.selectFrom("projects").selectAll().where("id", "=", job.project_id).executeTakeFirst();
  if (!row) return void await finish("failed", { error: "The project no longer exists." });
  const checked = await db2.selectFrom("project_revisions").select(["storyboard", "plan"]).where("project_id", "=", row.id).where("revision", "=", job.revision).executeTakeFirst();
  if (!checked) return void await finish("failed", { error: "The storyboard this job was started on is no longer available. Start the job again." });
  const strange = badThemeName(checked.storyboard);
  if (strange) return void await finish("failed", { error: `"${strange.slice(0, 60)}" is not a theme name. Use a theme's id, such as "glass".` });
  const project = {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    storyboard: checked.storyboard,
    plan: checked.plan ?? null,
    approved: row.approved_revision !== null && (row.approved_revision === job.revision || row.made_at !== null)
  };
  let workspace = null;
  let output = "";
  let flushed = "";
  let step = "Getting the project ready";
  const flush = async () => {
    const tail = tidy(output, deps2.pipelineDir, project.name).slice(-LOG_TAIL);
    if (tail === flushed) return;
    flushed = tail;
    await db2.updateTable("jobs").set({ log: tail, step }).where("id", "=", jobId).execute().catch(() => void 0);
  };
  let beats = 0;
  const ticker = setInterval(() => {
    void flush();
    if (++beats % 5 === 0) void db2.updateTable("jobs").set({ heartbeat_at: /* @__PURE__ */ new Date() }).where("id", "=", jobId).execute().catch(() => void 0);
  }, 2e3);
  try {
    if (deps2.builtinThemes) await sweep({ pipelineDir: deps2.pipelineDir, builtinThemes: deps2.builtinThemes, musicCatalog: deps2.musicCatalog });
    const owner = await db2.selectFrom("users").select(["settings", "style"]).where("id", "=", row.owner_id).executeTakeFirst();
    workspace = await prepareWorkspace(deps2, project, {
      settings: owner?.settings ?? {},
      style: owner?.style ?? null,
      spec: job.kind === "template" ? job.input.spec : void 0,
      // A theme trial's script is data: written to a file of its own, one line per shot, for the command to read.
      trialScript: job.kind === "trial" && Array.isArray(job.input.script) ? job.input.script.filter((line) => typeof line === "string").map((line) => line.replace(/[\r\n]+/g, " ")) : void 0
    });
    const env2 = { ...workspace.env };
    const voiceOf = (holder) => holder?.voice?.provider;
    if (deps2.secretsKey && (voiceOf(project.storyboard) ?? voiceOf(owner?.settings)) === "elevenlabs") {
      const stored = await db2.selectFrom("user_secrets").select("sealed").where("user_id", "=", row.owner_id).where("name", "=", "elevenlabs").executeTakeFirst();
      const key = stored && openSecret(stored.sealed, deps2.secretsKey);
      if (key) env2.ELEVENLABS_API_KEY = key;
    }
    if ((job.kind === "make" || job.kind === "combine") && row.made_at !== null && job.input.scale !== 0.5) {
      const current = join5(workspace.dir, "out/cut.mp4");
      if (existsSync2(current)) {
        const taken = (await readdir3(join5(workspace.dir, "out"))).flatMap((name) => /^cut-v(\d+)\.mp4$/.exec(name)?.[1] ?? []).map(Number);
        await copyFile2(current, join5(workspace.dir, "out", `cut-v${Math.max(0, ...taken) + 1}.mp4`));
      }
    }
    if (job.kind === "example" && (job.input.example === "faceless-ai-voice" || job.input.example === "talking-head")) {
      const source = join5(deps2.pipelineDir, "examples", job.input.example);
      step = "Copying the example";
      await cp2(source, workspace.dir, { recursive: true, filter: (file) => !/(^|[\\/])(thumbnails|out|\.cache|build-storyboard\.(mjs|py)|script\.md)$/.test(file.slice(source.length)) });
      const storyboardFile = join5(workspace.dir, "storyboard.json");
      await writeFile4(storyboardFile, (await readFile4(storyboardFile, "utf8")).split(`projects/${job.input.example}/`).join(`projects/${project.name}/`));
      output += `Copied the "${job.input.example}" example into this project.
`;
    }
    let exitCode = 0;
    for (const command of commandsFor(job.kind, { project: project.name, input: job.input, theme: typeof project.storyboard.theme === "string" ? project.storyboard.theme : null })) {
      step = command.label;
      await flush();
      exitCode = await deps2.runCommand(command, {
        pipelineDir: deps2.pipelineDir,
        env: env2,
        timeoutMs: deps2.commandTimeoutMs,
        onOutput: (chunk) => {
          output += chunk;
          const stage = /(?:^|\n)— ([^\n]{1,80})\n[^—]*$/.exec(output.slice(-2e3));
          if (stage) step = stage[1];
        }
      });
      if (exitCode !== 0) break;
    }
    clearInterval(ticker);
    if (job.kind === "trial" && exitCode === 0 && /\bskipped:/.test(output)) exitCode = 1;
    const measured = join5(deps2.pipelineDir, "style/references", STYLE_REFERENCE);
    if (job.kind === "style" && existsSync2(measured)) {
      try {
        const style = JSON.parse(await readFile4(join5(measured, "style.json"), "utf8"));
        const name = typeof job.input.styleName === "string" && /^(?!profile$)[a-z0-9][a-z0-9-]{0,39}$/.test(job.input.styleName) ? job.input.styleName : STYLE_REFERENCE;
        await db2.insertInto("user_styles").values({ owner_id: row.owner_id, name, style: json(style) }).onConflict((conflict) => conflict.columns(["owner_id", "name"]).doUpdateSet({ style: json(style) })).execute();
      } catch (error) {
        deps2.log.error({ err: error, jobId }, "could not keep the measured style");
      }
      await rm4(join5(workspace.dir, "style-reference"), { recursive: true, force: true });
      await rename2(measured, join5(workspace.dir, "style-reference"));
    }
    const files = await collectOutputs(deps2, project, workspace);
    const log2 = tidy(output, deps2.pipelineDir, project.name).slice(-LOG_TAIL);
    await syncReview(deps2, project.id, workspace);
    const rewritten = await changedStoryboard(workspace);
    if (rewritten) {
      const saved = await db2.transaction().execute(async (trx) => {
        const next = await trx.updateTable("projects").set({ storyboard: json(rewritten), revision: job.revision + 1, updated_at: /* @__PURE__ */ new Date() }).where("id", "=", project.id).where("revision", "=", job.revision).returning("revision").executeTakeFirst();
        if (next) await trx.insertInto("project_revisions").values({ project_id: project.id, revision: next.revision, storyboard: json(rewritten), plan: project.plan ? json(project.plan) : null, source: "worker" }).execute();
        return next;
      });
      if (!saved) deps2.log.info({ jobId }, "storyboard changed during the job; kept the newer one");
    }
    if (job.kind === "make" && files.includes("out/cut.mp4")) {
      await db2.updateTable("projects").set({ made_at: /* @__PURE__ */ new Date() }).where("id", "=", project.id).where("made_at", "is", null).execute();
    }
    if (exitCode === 0) {
      await finish("succeeded", { files, log: log2 });
    } else {
      const lastLines = log2.trim().split("\n").slice(-12).join("\n");
      await finish("failed", { files, log: log2, error: lastLines || `The job stopped with exit code ${exitCode}.` });
    }
    deps2.log.info({ jobId, kind: job.kind, exitCode, files: files.length }, "job finished");
  } catch (error) {
    clearInterval(ticker);
    deps2.log.error({ err: error, jobId }, "job crashed");
    await finish("failed", { error: "The job could not be run. Try again; if it keeps failing, the service has a problem.", log: tidy(output, deps2.pipelineDir, project.name).slice(-LOG_TAIL) });
  } finally {
    clearInterval(ticker);
    if (workspace) await disposeWorkspace(deps2, project.id, workspace).catch((error) => deps2.log.error({ err: error, jobId }, "could not clean up the workspace"));
  }
}

// src/index.ts
var env = readEnv({
  SUPABASE_DB_POSTGRES_URL: { required: true },
  SUPABASE_DB_URL: { required: true },
  SUPABASE_DB_SECRET_KEY: { required: true },
  REDIS_URL: { required: false, default: "redis://127.0.0.1:6379" },
  // Opens users' own sealed keys (their ElevenLabs key) for their own jobs. Same value as the API's.
  SECRETS_KEY: { required: false },
  // The longest one job step may run, in minutes.
  JOB_TIMEOUT_MINUTES: { required: false, default: "45" },
  // A checkout of the open-source repo with `npm run setup` done. In the image it is baked in.
  PIPELINE_DIR: { required: false, default: "../../.pipeline" },
  WORKER_CACHE_DIR: { required: false, default: "../../.pipeline/.worker-cache" },
  // Python in a user's own theme runs inside the pipeline's process: only when every job has a container of its own.
  ALLOW_THEME_PYTHON: { required: false, default: "false" },
  LOG_LEVEL: { required: false, default: "info" },
  NODE_ENV: { required: false, default: "development" }
});
var log = pino({ level: env.LOG_LEVEL, ...env.NODE_ENV === "development" ? { transport: { target: "pino-pretty" } } : {} });
var pipelineDir = resolve(env.PIPELINE_DIR);
if (!existsSync3(resolve(pipelineDir, "pipeline/make.mjs"))) {
  log.error({ pipelineDir }, "PIPELINE_DIR is not a checkout of the pipeline");
  process.exit(1);
}
var egress = await startEgressProxy();
process.env.CONTENTSKILLS_EGRESS_PROXY = egress.url;
var db = createDb(env.SUPABASE_DB_POSTGRES_URL);
var deps = {
  db,
  storage: createSupabaseStorage({ url: env.SUPABASE_DB_URL, secretKey: env.SUPABASE_DB_SECRET_KEY }),
  pipelineDir,
  cacheDir: resolve(env.WORKER_CACHE_DIR),
  runCommand: runPipelineCommand,
  secretsKey: env.SECRETS_KEY,
  commandTimeoutMs: Number(env.JOB_TIMEOUT_MINUTES) * 6e4,
  allowThemePython: env.ALLOW_THEME_PYTHON === "true",
  builtinThemes: await builtinThemesOf(pipelineDir),
  musicCatalog: existsSync3(resolve(pipelineDir, "library/_shared/music/catalog.json")) ? readFileSync(resolve(pipelineDir, "library/_shared/music/catalog.json"), "utf8") : void 0,
  log
};
var worker = createJobWorker(env.REDIS_URL, RENDER_QUEUE, async (message) => runJob(deps, message.data.jobId), { concurrency: 1 });
worker.on("ready", () => log.info({ queue: RENDER_QUEUE, pipelineDir, egressProxy: egress.url }, "render worker ready"));
worker.on("error", (error) => log.error({ err: error }, "worker error"));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    log.info({ signal }, "finishing the current job, then stopping");
    void worker.close().then(() => Promise.all([db.destroy(), egress.close()])).then(() => process.exit(0));
  });
}
//# sourceMappingURL=index.js.map