import { Router, type IRouter } from "express";
import { eq, desc, gte, sql, count } from "drizzle-orm";
import { db, incidentsTable, alertsTable, camerasTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetRecentIncidentsResponse,
  GetIncidentTrendResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [totalIncidentsResult] = await db.select({ count: count() }).from(incidentsTable);
  const totalIncidents = totalIncidentsResult?.count ?? 0;

  const activeResult = await db
    .select({ count: count() })
    .from(incidentsTable)
    .where(sql`${incidentsTable.status} != 'resolved'`);
  const activeIncidents = activeResult[0]?.count ?? 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const resolvedTodayResult = await db
    .select({ count: count() })
    .from(incidentsTable)
    .where(sql`${incidentsTable.status} = 'resolved' AND ${incidentsTable.resolvedAt} >= ${today}`);
  const resolvedToday = resolvedTodayResult[0]?.count ?? 0;

  const [alertsResult] = await db.select({ count: count() }).from(alertsTable);
  const totalAlertsSent = alertsResult?.count ?? 0;

  const [activeCamerasResult] = await db
    .select({ count: count() })
    .from(camerasTable)
    .where(eq(camerasTable.active, true));
  const activeCameras = activeCamerasResult?.count ?? 0;

  const [totalCamerasResult] = await db.select({ count: count() }).from(camerasTable);
  const totalCameras = totalCamerasResult?.count ?? 0;

  const severityRows = await db
    .select({ severity: incidentsTable.severity, count: count() })
    .from(incidentsTable)
    .groupBy(incidentsTable.severity);

  const incidentsBySeverity = { low: 0, medium: 0, high: 0, critical: 0 };
  for (const row of severityRows) {
    const sev = row.severity as keyof typeof incidentsBySeverity;
    if (sev in incidentsBySeverity) {
      incidentsBySeverity[sev] = row.count;
    }
  }

  const resolvedWithTimes = await db
    .select({
      detectedAt: incidentsTable.detectedAt,
      resolvedAt: incidentsTable.resolvedAt,
    })
    .from(incidentsTable)
    .where(sql`${incidentsTable.resolvedAt} IS NOT NULL`)
    .limit(20);

  let avgResponseTime = 0;
  if (resolvedWithTimes.length > 0) {
    const totalMs = resolvedWithTimes.reduce((sum, r) => {
      return sum + (r.resolvedAt!.getTime() - r.detectedAt.getTime());
    }, 0);
    avgResponseTime = Math.round(totalMs / resolvedWithTimes.length / 60000);
  }

  res.json(GetDashboardStatsResponse.parse({
    totalIncidents,
    activeIncidents,
    resolvedToday,
    totalAlertsSent,
    activeCameras,
    totalCameras,
    avgResponseTime,
    incidentsBySeverity,
  }));
});

router.get("/dashboard/recent-incidents", async (_req, res): Promise<void> => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const incidents = await db
    .select()
    .from(incidentsTable)
    .where(gte(incidentsTable.detectedAt, since))
    .orderBy(desc(incidentsTable.detectedAt))
    .limit(20);

  res.json(GetRecentIncidentsResponse.parse(incidents.map(i => ({
    ...i,
    detectedAt: i.detectedAt.toISOString(),
    notifiedAt: i.notifiedAt?.toISOString() ?? null,
    acknowledgedAt: i.acknowledgedAt?.toISOString() ?? null,
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
  }))));
});

router.get("/dashboard/incident-trend", async (_req, res): Promise<void> => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const incidents = await db
    .select()
    .from(incidentsTable)
    .where(gte(incidentsTable.detectedAt, since))
    .orderBy(incidentsTable.detectedAt);

  const trendMap = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    trendMap.set(d.toISOString().slice(0, 10), 0);
  }

  for (const incident of incidents) {
    const dateKey = incident.detectedAt.toISOString().slice(0, 10);
    trendMap.set(dateKey, (trendMap.get(dateKey) ?? 0) + 1);
  }

  const trend = Array.from(trendMap.entries()).map(([date, count]) => ({
    date,
    count,
    severity: "mixed",
  }));

  res.json(GetIncidentTrendResponse.parse(trend));
});

export default router;
