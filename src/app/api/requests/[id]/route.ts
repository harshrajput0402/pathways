import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth-api";
import { withStaff } from "@/lib/db";
import { jsonError, sameOrigin, validationError } from "@/lib/http";
import {
  canAssignProvider,
  canRemoveProvider,
  isAllowedTransition,
  RequestRuleError,
  type RequestStatus,
} from "@/lib/request-rules";
import { updateRequestSchema } from "@/lib/validation";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) return jsonError("Invalid request ID.", 400);

  try {
    const result = await withStaff(auth.staff, async (client) => {
      const requestResult = await client.query(
        `SELECT request.*,
                request.preferred_date::text AS preferred_date,
                assignment.provider_id AS active_provider_id,
                provider.full_name AS active_provider_name,
                provider.active AS active_provider_active
         FROM requests request
         LEFT JOIN assignments assignment
           ON assignment.request_id = request.id AND assignment.ended_at IS NULL
         LEFT JOIN providers provider ON provider.id = assignment.provider_id
         WHERE request.id = $1`,
        [id],
      );
      if (requestResult.rowCount === 0) return null;
      const events = await client.query(
        `SELECT event.id, event.event_type, event.previous_status, event.new_status,
                event.previous_provider_id, previous_provider.full_name AS previous_provider_name,
                event.new_provider_id, new_provider.full_name AS new_provider_name,
                event.created_at, staff.full_name AS actor_name
         FROM status_events event
         LEFT JOIN providers previous_provider ON previous_provider.id = event.previous_provider_id
         LEFT JOIN providers new_provider ON new_provider.id = event.new_provider_id
         LEFT JOIN staff_users staff ON staff.id = event.actor_id
         WHERE event.request_id = $1 ORDER BY event.created_at DESC`,
        [id],
      );
      return { request: requestResult.rows[0], events: events.rows };
    });
    if (!result) return jsonError("Request not found.", 404);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Could not load student request details.", error);
    return jsonError("Unable to load request details.", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const auth = await requireStaff();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) return jsonError("Invalid request ID.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = updateRequestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  try {
    await withStaff(auth.staff, async (client) => {
      const locked = await client.query<{
        status: RequestStatus;
        provider_id: string | null;
        provider_active: boolean | null;
      }>(
        `SELECT request.status, assignment.provider_id, provider.active AS provider_active
         FROM requests request
         LEFT JOIN assignments assignment
           ON assignment.request_id = request.id AND assignment.ended_at IS NULL
         LEFT JOIN providers provider ON provider.id = assignment.provider_id
         WHERE request.id = $1 FOR UPDATE OF request`,
        [id],
      );
      const current = locked.rows[0];
      if (!current) throw new RequestRuleError("Request not found.", 404);
      if (current.status === "closed") throw new RequestRuleError("Closed requests cannot be changed.", 409);
      if (input.status === "closed" && input.providerId !== undefined && input.providerId !== current.provider_id) {
        throw new RequestRuleError("A request cannot be assigned or unassigned while closing it.", 409);
      }

      const nextStatus = input.status ?? current.status;
      if (input.status && !isAllowedTransition(current.status, input.status)) {
        throw new RequestRuleError(`Status must move from ${current.status} to the next step only.`, 409);
      }
      if (input.status === "matched" && input.providerId === null && !current.provider_id) {
        throw new RequestRuleError("Assign an advisor before marking a request matched.", 409);
      }
      if (nextStatus === "matched" && input.providerId === null) {
        throw new RequestRuleError("A matched request must have an assigned advisor.", 409);
      }
      if (nextStatus === "matched" && !input.providerId && current.provider_id && !current.provider_active) {
        throw new RequestRuleError("The currently assigned advisor is inactive; choose an active advisor first.", 409);
      }

      let nextProviderId = current.provider_id;
      if (input.providerId !== undefined) {
        if (input.providerId === null) {
          if (!canRemoveProvider(current.status)) {
            throw new RequestRuleError("Matched or closed requests cannot be unassigned.", 409);
          }
          nextProviderId = null;
        } else {
          const provider = await client.query<{ active: boolean }>(
            "SELECT active FROM providers WHERE id = $1",
            [input.providerId],
          );
          if (provider.rowCount === 0 || !canAssignProvider(current.status, provider.rows[0].active)) {
            throw new RequestRuleError("Choose an active advisor for an open request.", 400);
          }
          nextProviderId = input.providerId;
        }
      }

      if (nextStatus === "matched" && !nextProviderId) {
        throw new RequestRuleError("Assign an advisor before marking a request matched.", 409);
      }

      if (input.providerId !== undefined && input.providerId !== current.provider_id) {
        if (current.provider_id) {
          await client.query(
            "UPDATE assignments SET ended_at = now() WHERE request_id = $1 AND ended_at IS NULL",
            [id],
          );
        }
        if (input.providerId) {
          await client.query(
            "INSERT INTO assignments (request_id, provider_id, assigned_by) VALUES ($1, $2, $3)",
            [id, input.providerId, auth.staff.id],
          );
        }
        await client.query(
          `INSERT INTO status_events
            (request_id, actor_id, event_type, previous_provider_id, new_provider_id)
           VALUES ($1, $2, 'provider_assigned', $3, $4)`,
          [id, auth.staff.id, current.provider_id, input.providerId],
        );
      }

      if (input.status) {
        await client.query("UPDATE requests SET status = $2, updated_at = now() WHERE id = $1", [
          id,
          input.status,
        ]);
        await client.query(
          `INSERT INTO status_events
            (request_id, actor_id, event_type, previous_status, new_status)
           VALUES ($1, $2, 'status_changed', $3, $4)`,
          [id, auth.staff.id, current.status, input.status],
        );
        if (input.status === "closed" && current.provider_id) {
          await client.query(
            "UPDATE assignments SET ended_at = now() WHERE request_id = $1 AND ended_at IS NULL",
            [id],
          );
          await client.query(
            `INSERT INTO status_events
              (request_id, actor_id, event_type, previous_provider_id)
             VALUES ($1, $2, 'provider_assigned', $3)`,
            [id, auth.staff.id, current.provider_id],
          );
        }
      }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof RequestRuleError) return jsonError(error.message, error.statusCode);
    console.error("Could not update student request.", error);
    return jsonError("Unable to update request.", 500);
  }
}
