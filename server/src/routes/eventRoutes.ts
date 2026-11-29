import { Router } from "express";
import {
  createEvent,
  getAllEvents,
  getEventById,
} from "../controllers/eventController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

router.get("/", getAllEvents);
router.get("/:id", getEventById);
router.post("/", authMiddleware, requireAdmin, createEvent);

export default router;
