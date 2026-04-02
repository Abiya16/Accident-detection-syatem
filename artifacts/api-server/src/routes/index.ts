import { Router, type IRouter } from "express";
import healthRouter from "./health";
import camerasRouter from "./cameras";
import incidentsRouter from "./incidents";
import alertsRouter from "./alerts";
import facilitiesRouter from "./facilities";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(camerasRouter);
router.use(incidentsRouter);
router.use(alertsRouter);
router.use(facilitiesRouter);
router.use(dashboardRouter);

export default router;
