import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, camerasTable } from "@workspace/db";
import {
  CreateCameraBody,
  DeleteCameraParams,
  ToggleCameraParams,
  ListCamerasResponse,
  ToggleCameraResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/cameras", async (_req, res): Promise<void> => {
  const cameras = await db.select().from(camerasTable).orderBy(camerasTable.createdAt);
  res.json(ListCamerasResponse.parse(cameras.map(c => ({
    ...c,
    lastChecked: c.lastChecked.toISOString(),
  }))));
});

router.post("/cameras", async (req, res): Promise<void> => {
  const parsed = CreateCameraBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [camera] = await db.insert(camerasTable).values({
    ...parsed.data,
    status: "online",
    active: true,
    lastChecked: new Date(),
  }).returning();

  res.status(201).json({
    ...camera,
    lastChecked: camera.lastChecked.toISOString(),
  });
});

router.delete("/cameras/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteCameraParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(camerasTable).where(eq(camerasTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Camera not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/cameras/:id/toggle", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ToggleCameraParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [camera] = await db.select().from(camerasTable).where(eq(camerasTable.id, params.data.id));
  if (!camera) {
    res.status(404).json({ error: "Camera not found" });
    return;
  }

  const [updated] = await db
    .update(camerasTable)
    .set({ active: !camera.active, status: camera.active ? "offline" : "online", lastChecked: new Date() })
    .where(eq(camerasTable.id, params.data.id))
    .returning();

  res.json(ToggleCameraResponse.parse({
    ...updated,
    lastChecked: updated.lastChecked.toISOString(),
  }));
});

export default router;
