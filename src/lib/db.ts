import { Pool, type PoolClient } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var pathwaysPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured.");
  if (!global.pathwaysPool) {
    global.pathwaysPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: true },
      max: 10,
    });
  }
  return global.pathwaysPool;
}

export type StaffIdentity = {
  id: string;
  role: "admin" | "employee";
};

export async function withActor<T>(
  actor: "public" | "auth" | "session" | "bootstrap" | "seed" | "tracking",
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return withTransaction(async (client) => {
    await client.query("SELECT set_config('app.actor', $1, true)", [actor]);
    return operation(client);
  });
}

export async function withStaff<T>(
  staff: StaffIdentity,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return withTransaction(async (client) => {
    await client.query("SELECT set_config('app.staff_id', $1, true)", [staff.id]);
    await client.query("SELECT set_config('app.staff_role', $1, true)", [staff.role]);
    return operation(client);
  });
}

async function withTransaction<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE pathways_app");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
