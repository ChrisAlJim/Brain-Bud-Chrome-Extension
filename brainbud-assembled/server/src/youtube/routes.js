import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { getMyUploads } from "./controllers.js";

// Read-only access to the user's own YouTube data. Authenticated like /ideas;
// the user's stored refresh token does the talking to Google underneath.
export const youtubeRouter = Router();
youtubeRouter.use(requireAuth);

youtubeRouter.get("/uploads", asyncHandler(getMyUploads));
