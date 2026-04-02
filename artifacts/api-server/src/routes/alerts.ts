import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, alertsTable } from "@workspace/db";
import {
  CreateAlertBody,
  ListAlertsQueryParams,
  ListAlertsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const params = ListAlertsQueryParams.safeParse(req.query);
  
  let alerts;
  if (params.success && params.data.incidentId) {
    alerts = await db
      .select()
      .from(alertsTable)
      .where(eq(alertsTable.incidentId, params.data.incidentId))
      .orderBy(alertsTable.createdAt);
  } else {
    alerts = await db.select().from(alertsTable).orderBy(alertsTable.createdAt);
  }

  res.json(ListAlertsResponse.parse(alerts.map(a => ({
    ...a,
    sentAt: a.sentAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  }))));
});

router.post("/alerts", async (req, res): Promise<void> => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const now = new Date();
  const [alert] = await db.insert(alertsTable).values({
    ...parsed.data,
    status: "sent",
    sentAt: now,
  }).returning();

  res.status(201).json({
    ...alert,
    sentAt: alert.sentAt?.toISOString() ?? null,
    createdAt: alert.createdAt.toISOString(),
  });
});

export default router;
