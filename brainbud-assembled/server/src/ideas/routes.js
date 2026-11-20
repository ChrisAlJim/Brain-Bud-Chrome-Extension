import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  listIdeas,
  getIdea,
  createIdea,
  updateIdea,
  linkMadeVideo,
  unlinkMadeVideo,
  deleteIdea,
  shareIdea,
  unshareIdea,
} from "./controllers.js";

// Thin routing layer: map URLs to controller functions. All logic lives in
// controllers.js. requireAuth gates every idea route; asyncHandler wraps the
// async controllers so rejected promises reach the global error handler.
export const ideasRouter = Router();
ideasRouter.use(requireAuth);

ideasRouter.get("/", asyncHandler(listIdeas));
ideasRouter.get("/:id", asyncHandler(getIdea));
ideasRouter.post("/", asyncHandler(createIdea));
ideasRouter.patch("/:id", asyncHandler(updateIdea));
ideasRouter.post("/:id/link", asyncHandler(linkMadeVideo));
ideasRouter.delete("/:id/link", asyncHandler(unlinkMadeVideo));
ideasRouter.post("/:id/share", asyncHandler(shareIdea));
ideasRouter.delete("/:id/share", asyncHandler(unshareIdea));
ideasRouter.delete("/:id", asyncHandler(deleteIdea));
