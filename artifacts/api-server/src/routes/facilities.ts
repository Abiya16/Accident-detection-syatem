import { Router, type IRouter } from "express";
import { ListFacilitiesQueryParams, ListFacilitiesResponse } from "@workspace/api-zod";
import { fetchNearbyFacilities } from "../lib/facilities";

const router: IRouter = Router();

router.get("/facilities", async (req, res): Promise<void> => {
  const params = ListFacilitiesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const facilities = await fetchNearbyFacilities(
    params.data.lat,
    params.data.lng,
    params.data.radius ?? 5000
  );

  const filtered = params.data.type
    ? facilities.filter(f => f.type === params.data.type)
    : facilities;

  res.json(ListFacilitiesResponse.parse(filtered));
});

export default router;
