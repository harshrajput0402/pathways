import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: true } });

const providers = [
  ["Asha Mehta", "asha.mentor@example.test", ["Global"], ["English", "Hindi"], ["Career guidance", "Skills development"]],
  ["Daniel Reyes", "daniel.mentor@example.test", ["Global"], ["English"], ["Education planning", "International pathways"]],
  ["Mina Park", "mina.mentor@example.test", ["Global"], ["English", "Hindi"], ["Employer matching", "Career guidance"]],
];

try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.actor', 'seed', true)");
    for (const [name, email, areas, languages, specializations] of providers) {
      await client.query(
        `INSERT INTO providers (full_name, email, areas, languages, specializations)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING`,
        [name, email, areas, languages, specializations],
      );
    }
    await client.query(
      `INSERT INTO requests
        (name, phone, request_type, city_area, language, education_level, target_country, career_goal, status)
       SELECT sample.name, sample.phone, sample.request_type, sample.city_area, sample.language,
              sample.education_level, sample.target_country, sample.career_goal, 'new'
       FROM (VALUES
         ('Jordan Sample', '+1 202 555 0101', 'Career guidance', 'Global', 'English', 'University student', 'Canada', 'Explore career paths in technology'),
         ('Riya Example', '+91 202 555 0102', 'Education planning', 'Global', 'Hindi', 'Recent graduate', 'Germany', 'Plan an international study pathway'),
         ('Alex Demo', '+44 20 7946 0103', 'Skills development', 'Global', 'English', 'Early career', 'United Kingdom', 'Prepare for a digital career')
       ) AS sample(name, phone, request_type, city_area, language, education_level, target_country, career_goal)
       WHERE NOT EXISTS (SELECT 1 FROM requests existing WHERE existing.phone = sample.phone)`,
    );
    await client.query(
      `INSERT INTO status_events (request_id, event_type, new_status)
       SELECT id, 'request_created', 'new'
       FROM requests
       WHERE phone IN ('+1 202 555 0101', '+91 202 555 0102', '+44 20 7946 0103')
         AND NOT EXISTS (
           SELECT 1 FROM status_events event
           WHERE event.request_id = requests.id AND event.event_type = 'request_created'
         )`,
    );
    await client.query("COMMIT");
    console.log("Seeded three advisors and sample requests.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
