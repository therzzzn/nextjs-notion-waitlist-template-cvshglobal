import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const args = process.argv.slice(2);
let outPath = "";
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--out" && args[i + 1]) {
    outPath = args[i + 1];
    i += 1;
  }
}

const configuredPath = process.env.WAITLIST_DB_PATH?.trim();
const dbPath = path.resolve(
  process.cwd(),
  configuredPath || "data/waitlist.db",
);

let rows = [];
if (fs.existsSync(dbPath)) {
  const db = new Database(dbPath, { readonly: true });
  try {
    const table = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'signups'",
      )
      .get();
    if (table) {
      rows = db
        .prepare(
          "SELECT id, name, email, created_at FROM signups ORDER BY id ASC",
        )
        .all();
    }
  } finally {
    db.close();
  }
} else {
  console.error(
    `No waitlist database found at ${dbPath}; exporting header only.`,
  );
}

function escapeCsv(value) {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

const header = ["id", "name", "email", "created_at"];
const lines = [
  header.join(","),
  ...rows.map((row) => header.map((key) => escapeCsv(row[key])).join(",")),
];
const csv = `${lines.join("\n")}\n`;

if (outPath) {
  const resolvedOut = path.resolve(process.cwd(), outPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, csv, "utf8");
  console.error(`Exported ${rows.length} signup(s) to ${resolvedOut}`);
} else {
  process.stdout.write(csv);
}
