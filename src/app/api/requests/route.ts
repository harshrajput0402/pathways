import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { withActor, withStaff } from "@/lib/db";
import { requireStaff } from "@/lib/auth-api";
import { jsonError, sameOrigin, validationError } from "@/lib/http";
import { requestSchema } from "@/lib/validation";
import { toCsv } from "@/lib/csv";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;
  const id = randomUUID();

  try {
    const saved = await withActor("public", async (client) => {
      await client.query(
        `INSERT INTO requests
          (id, name, phone, request_type, city_area, preferred_date, language,
           education_level, target_country, career_goal, notes, status)
         VALUES ($1, $2, $3, $4, $5, NULLIF($6, '')::date, $7, NULLIF($8, ''), NULLIF($9, ''),
                 NULLIF($10, ''), NULLIF($11, ''), 'new')`,
        [
          id,
          data.name,
          data.phone,
          data.requestType,
          data.cityArea,
          data.preferredDate,
          data.language,
          data.educationLevel,
          data.targetCountry,
          data.careerGoal,
          data.notes,
        ],
      );
      await client.query(
        `INSERT INTO status_events (request_id, event_type, new_status)
         VALUES ($1, 'request_created', 'new')`,
        [id],
      );
      return id;
    });
    return NextResponse.json({ id: saved }, { status: 201 });
  } catch (error) {
    console.error("Could not save public student request.", error);
    return jsonError("We couldn’t save your request. Please try again.", 500);
  }
}

export async function GET(request: Request) {
  const auth = await requireStaff();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") ?? "").trim().slice(0, 120);
  const status = url.searchParams.get("status") ?? "";
  const requestType = (url.searchParams.get("requestType") ?? "").trim().slice(0, 100);
  const city = (url.searchParams.get("city") ?? "").trim().slice(0, 160);
  const page = Math.max(1, Math.min(10000, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
  const pageSize = 12;
  const exportCsv = url.searchParams.get("format") === "csv";

  if (status && !["new", "contacted", "matched", "closed"].includes(status)) {
    return jsonError("Invalid status filter.", 400);
  }

  try {
    const result = await withStaff(auth.staff, async (client) => {
      const filters: string[] = [];
      const values: string[] = [];
      const addFilter = (sql: string, value: string) => {
        values.push(value);
        filters.push(sql.replace("?", `$${values.length}`));
      };
      if (search) {
        values.push(`%${search}%`);
        const index = values.length;
        filters.push(`(name ILIKE $${index} OR phone ILIKE $${index} OR career_goal ILIKE $${index})`);
      }
      if (requestType) addFilter("request_type = ?", requestType);
      if (city) addFilter("city_area ILIKE ?", `%${city}%`);
      if (status) addFilter("status = ?", status);

      const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
      const count = await client.query<{ count: string }>(
        `SELECT count(*)::text AS count FROM requests ${where}`,
        values,
      );
      const listValues = exportCsv ? values : [...values, pageSize, (page - 1) * pageSize];
      const rows = await client.query(
        `SELECT request.id, request.name, request.request_type, request.city_area, request.language,
                request.status, request.created_at, provider.full_name AS provider_name
         FROM requests request
         LEFT JOIN assignments assignment
           ON assignment.request_id = request.id AND assignment.ended_at IS NULL
         LEFT JOIN providers provider ON provider.id = assignment.provider_id
         ${where}
         ORDER BY request.created_at DESC
         ${exportCsv ? "" : `LIMIT $${values.length + 1} OFFSET $${values.length + 2}`}`,
        listValues,
      );
      const counts = await client.query<{ status: string; count: string }>(
        "SELECT status, count(*)::text AS count FROM requests GROUP BY status",
      );
      return {
        rows: rows.rows,
        total: Number(count.rows[0].count),
        page,
        pageSize,
        statusCounts: Object.fromEntries(counts.rows.map((item) => [item.status, Number(item.count)])),
      };
    });
    if (exportCsv) {
      const csv = toCsv([
        ["Reference ID", "Student", "Request type", "City / area", "Language", "Advisor", "Status", "Received"],
        ...result.rows.map((row) => [row.id, row.name, row.request_type, row.city_area, row.language, row.provider_name, row.status, row.created_at]),
      ]);
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="student-requests.csv"',
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("Could not list student requests.", error);
    return jsonError("Unable to load requests.", 500);
  }
}
