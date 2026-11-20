import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { getPublicIdea } from "./controllers.js";

// The ONLY unauthenticated idea route. It lives outside ideasRouter on purpose
// — ideasRouter.use(requireAuth) gates everything under /ideas, so a public
// read can't hang off there. Token-gated, read-only, redacted output.
export const publicRouter = Router();

publicRouter.get("/ideas/:token", asyncHandler(getPublicIdea));
