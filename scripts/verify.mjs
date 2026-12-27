import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const results = [];
let failed = false;

function check(label, condition, detail = "") {
  if (condition) {
    results.push(`PASS  ${label}${detail ? ` — ${detail}` : ""}`);
  } else {
    failed = true;
    results.push(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => resolve(address.port));
    });
  });
}

function readCount(dbPath) {
  const db = new Database(dbPath, { readonly: true });
  try {
    return db.prepare("SELECT COUNT(*) AS count FROM signups").get().count;
  } finally {
    db.close();
  }
}

function readRows(dbPath) {
  const db = new Database(dbPath, { readonly: true });
  try {
    return db
      .prepare("SELECT id, name, email, created_at FROM signups ORDER BY id")
      .all();
  } finally {
    db.close();
  }
}

async function postJson(baseUrl, body, headers = {}) {
  const response = await fetch(`${baseUrl}/api/waitlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

if (!fs.existsSync(path.join(root, ".next", "BUILD_ID"))) {
  console.error("No production build found. Run `npm run build` first.");
  process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cvsh-mag-verify-"));
const dbPath = path.join(tmpDir, "waitlist.db");
const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;

const serverLogs = [];
const server = spawn(
  process.execPath,
  [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"],
  {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "production",
      WAITLIST_DB_PATH: dbPath,
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

server.stdout.on("data", (chunk) => serverLogs.push(chunk.toString()));
server.stderr.on("data", (chunk) => serverLogs.push(chunk.toString()));

let serverExited = false;
server.on("exit", () => {
  serverExited = true;
});

async function stopServer() {
  if (serverExited) return;
  server.kill("SIGTERM");
  for (let i = 0; i < 40 && !serverExited; i += 1) {
    await sleep(100);
  }
  if (!serverExited) {
    server.kill("SIGKILL");
  }
}

try {
  let ready = false;
  for (let i = 0; i < 120; i += 1) {
    if (serverExited) break;
    try {
      const response = await fetch(`${baseUrl}/`);
      if (response.status === 200) {
        ready = true;
        break;
      }
    } catch {
      // server not up yet
    }
    await sleep(250);
  }

  if (!ready) {
    throw new Error(
      `Server did not become ready on ${baseUrl}.\n${serverLogs.join("")}`,
    );
  }

  // 1. Landing page
  const home = await fetch(`${baseUrl}/`);
  const html = await home.text();
  const lowerHtml = html.toLowerCase();
  check("GET / returns 200", home.status === 200, `status ${home.status}`);
  check("GET / shows CVSH MAG", html.includes("CVSH MAG"));
  const forbidden = [
    "notion",
    "lakshaybhushan",
    "lakshay",
    "blakssh",
    "use this template",
    "use template",
    "waitlist template",
  ];
  const foundForbidden = forbidden.filter((word) => lowerHtml.includes(word));
  check(
    "GET / has no template leftovers",
    foundForbidden.length === 0,
    foundForbidden.length
      ? `found: ${foundForbidden.join(", ")}`
      : "none found",
  );
  check(
    "GET / metadata names CVSH MAG",
    /<title[^>]*>[^<]*CVSH MAG[^<]*<\/title>/i.test(html) &&
      lowerHtml.includes("og:site_name"),
  );
  check(
    "GET / footer links to CVSH GLOBAL",
    html.includes("https://www.cvshglobal.com") &&
      html.includes("CVSH GLOBAL"),
  );

  // 2. Valid signup
  const created = await postJson(baseUrl, {
    name: "Sora Test",
    email: "sora@example.com",
  });
  check(
    "POST valid signup returns 200",
    created.status === 200 &&
      created.json?.success === true &&
      created.json?.duplicate === false,
    `status ${created.status}, body ${created.text}`,
  );
  let count = readCount(dbPath);
  let rows = readRows(dbPath);
  check(
    "signup row is stored in SQLite",
    count === 1 &&
      rows[0]?.name === "Sora Test" &&
      rows[0]?.email === "sora@example.com",
    `count ${count}, row ${JSON.stringify(rows[0] ?? null)}`,
  );

  // 3. Duplicate signup (case-insensitive email)
  const duplicate = await postJson(baseUrl, {
    name: "Sora Duplicate",
    email: "SORA@Example.com",
  });
  check(
    "duplicate signup is handled",
    duplicate.status === 200 && duplicate.json?.duplicate === true,
    `status ${duplicate.status}, body ${duplicate.text}`,
  );
  count = readCount(dbPath);
  rows = readRows(dbPath);
  check(
    "duplicate does not create a second row",
    count === 1 && rows[0]?.name === "Sora Test",
    `count ${count}, name ${rows[0]?.name}`,
  );

  // 4. Invalid email
  const invalid = await postJson(baseUrl, {
    name: "Bad Email",
    email: "not-an-email",
  });
  check(
    "invalid email is rejected",
    invalid.status === 400 && invalid.json?.success === false,
    `status ${invalid.status}, body ${invalid.text}`,
  );
  check("invalid email is not stored", readCount(dbPath) === 1);

  // 5. Empty submission
  const empty = await postJson(baseUrl, { name: "", email: "" });
  check(
    "empty submission is rejected",
    empty.status === 400 && empty.json?.success === false,
    `status ${empty.status}, body ${empty.text}`,
  );
  check("empty submission is not stored", readCount(dbPath) === 1);

  // 6. Oversized submission
  const oversized = await postJson(baseUrl, {
    name: "A".repeat(10_000),
    email: "big@example.com",
  });
  check(
    "oversized submission is rejected",
    oversized.status === 413 && oversized.json?.success === false,
    `status ${oversized.status}, body ${oversized.text}`,
  );
  check("oversized submission is not stored", readCount(dbPath) === 1);

  // 7. Honeypot submission
  const honeypot = await postJson(baseUrl, {
    name: "Spam Bot",
    email: "bot@example.com",
    website: "https://spam.example",
  });
  check(
    "honeypot is silently accepted",
    honeypot.status === 200,
    `status ${honeypot.status}, body ${honeypot.text}`,
  );
  check("honeypot is not stored", readCount(dbPath) === 1);

  // 8. Rate limit per IP (isolated test IP)
  let limitedStatus = 0;
  for (let i = 0; i < 11; i += 1) {
    const response = await postJson(
      baseUrl,
      { name: "Rate Test", email: "bad-email" },
      { "x-forwarded-for": "203.0.113.77" },
    );
    limitedStatus = response.status;
  }
  check(
    "per-IP rate limit returns 429",
    limitedStatus === 429,
    `last status ${limitedStatus}`,
  );

  // 9. Export command
  const exported = spawnSync(
    process.execPath,
    [path.join(root, "scripts", "export-waitlist.mjs")],
    {
      cwd: root,
      env: { ...process.env, WAITLIST_DB_PATH: dbPath },
      encoding: "utf8",
    },
  );
  const csvLines = (exported.stdout || "").trim().split("\n");
  check(
    "export:waitlist prints CSV with the stored signup",
    exported.status === 0 &&
      csvLines[0] === "id,name,email,created_at" &&
      csvLines.length === 2 &&
      csvLines[1].includes("Sora Test") &&
      csvLines[1].includes("sora@example.com"),
    `exit ${exported.status}, lines ${csvLines.length}`,
  );
} catch (error) {
  failed = true;
  results.push(
    `FAIL  ${error instanceof Error ? error.message : String(error)}`,
  );
} finally {
  await stopServer();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log(results.join("\n"));
if (failed && serverLogs.length) {
  console.log("\n--- server logs ---\n" + serverLogs.join(""));
}
process.exit(failed ? 1 : 0);
