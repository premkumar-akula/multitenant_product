import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../db/pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const masterSql = fs.readFileSync(
  path.join(__dirname, "../db/master-schema.sql"),
  "utf8"
);

async function main() {
  console.log("Initializing master database...");
  await pool.query(masterSql);
  console.log("Master schema ready (organizations, users).");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
