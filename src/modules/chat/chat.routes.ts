import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { handleReviewChat } from "./chat.controllers.js";

export const chatRouter = Router()

chatRouter.post("/", authMiddleware, handleReviewChat)