import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const input = createInterface({ input: stdin, output: stdout });
const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: true } });

function promptHidden(message: string): Promise<string> {
  if (!stdin.isTTY || !stdin.setRawMode) {
    throw new Error("Run this setup command in an interactive terminal so the password stays hidden.");
  }
  return new Promise((resolve, reject) => {
    let value = "";
    stdout.write(message);
    stdin.setRawMode(true);
    stdin.resume();
    const finish = (error?: Error) => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: Buffer) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Admin setup cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    };
    stdin.on("data", onData);
  });
}

try {
  const email = (await input.question("First admin email: ")).trim().toLowerCase();
  const name = (await input.question("Admin full name: ")).trim();
  input.close();
  const password = await promptHidden("Admin password (12+ characters; hidden): ");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (name.length < 1 || name.length > 120) throw new Error("Name must be 1–120 characters.");
  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must be 12–128 characters.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.actor', 'bootstrap', true)");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('pathways-connect-first-admin'))");
    const existing = await client.query("SELECT count(*)::int AS count FROM staff_users");
    if (existing.rows[0].count > 0) throw new Error("An account already exists; use the admin console to add staff.");
    const passwordHash = await bcrypt.hash(password, 12);
    await client.query(
      `INSERT INTO staff_users (full_name, email, password_hash, role, must_change_password)
       VALUES ($1, $2, $3, 'admin', false)`,
      [name, email, passwordHash],
    );
    await client.query("COMMIT");
    console.log(`Created the first administrator: ${email}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  input.close();
  await pool.end();
}
