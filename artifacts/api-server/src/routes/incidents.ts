import { Router, type IRouter } from "express";
import { eq, desc, and, gte } from "drizzle-orm";
import { db, incidentsTable, timelineTable, alertsTable } from "@workspace/db";
import {
  CreateIncidentBody,
  UpdateIncidentBody,
  GetIncidentParams,
  UpdateIncidentParams,
  GetIncidentTimelineParams,
  ListIncidentsQueryParams,
} from "@workspace/api-zod";
import { fetchNearbyFacilities } from "../lib/facilities";

const router: IRouter = Router();

router.get("/incidents", async (req, res): Promise<void> => {
  const params = ListIncidentsQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 50) : 50;

  let query = db.select().from(incidentsTable).$dynamic();

  if (params.success && params.data.status) {
    query = query.where(eq(incidentsTable.status, params.data.status));
  }

  const incidents = await query.orderBy(desc(incidentsTable.detectedAt)).limit(limit);
  res.json(incidents.map(i => mapIncident(i)));
});

router.post("/incidents", async (req, res): Promise<void> => {
  const parsed = CreateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [incident] = await db.insert(incidentsTable).values({
    ...parsed.data,
    status: "detected",
    detectedAt: new Date(),
  }).returning();

  await db.insert(timelineTable).values({
    incidentId: incident.id,
    event: "detected",
    description: "Accident detected by AI motion detection system",
    timestamp: new Date(),
  });

  res.status(201).json(mapIncident(incident));
});

router.get("/incidents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetIncidentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, params.data.id));
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  const facilities = await fetchNearbyFacilities(incident.latitude, incident.longitude);
  res.json({ ...mapIncident(incident), nearbyFacilities: facilities });
});

router.patch("/incidents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateIncidentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateIncidentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };

  if (parsed.data.status === "notified") {
    updateData.notifiedAt = new Date();
  } else if (parsed.data.status === "acknowledged") {
    updateData.acknowledgedAt = new Date();
  } else if (parsed.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }

  const [updated] = await db
    .update(incidentsTable)
    .set(updateData)
    .where(eq(incidentsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  if (parsed.data.status) {
    const statusDescriptions: Record<string, string> = {
      notified: "Emergency services have been notified",
      acknowledged: "Incident acknowledged by operator",
      resolved: "Incident marked as resolved",
    };
    await db.insert(timelineTable).values({
      incidentId: updated.id,
      event: parsed.data.status,
      description: statusDescriptions[parsed.data.status] ?? `Status updated to ${parsed.data.status}`,
      timestamp: new Date(),
    });
  }

  res.json(mapIncident(updated));
});

router.get("/incidents/:id/timeline", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetIncidentTimelineParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const events = await db
    .select()
    .from(timelineTable)
    .where(eq(timelineTable.incidentId, params.data.id))
    .orderBy(timelineTable.timestamp);

  res.json(events.map(e => ({
    ...e,
    timestamp: e.timestamp.toISOString(),
  })));
});

function mapIncident(i: typeof incidentsTable.$inferSelect) {
  return {
    ...i,
    detectedAt: i.detectedAt.toISOString(),
    notifiedAt: i.notifiedAt?.toISOString() ?? null,
    acknowledgedAt: i.acknowledgedAt?.toISOString() ?? null,
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
  };
}

export default router;
