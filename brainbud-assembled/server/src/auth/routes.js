import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth } from "../middleware/auth.js";
import {
  startGoogleLogin,
  googleCallback,
  getMe,
  logout,
} from "./controllers.js";

// Thin routing layer: map URLs to controller functions. All logic lives in
// controllers.js. asyncHandler wraps the async controllers so rejected
// promises reach the global error handler.
export const authRouter = Router();

authRouter.get("/google", startGoogleLogin);
authRouter.get("/google/callback", asyncHandler(googleCallback));
authRouter.get("/me", requireAuth, asyncHandler(getMe));
authRouter.post("/logout", logout);
