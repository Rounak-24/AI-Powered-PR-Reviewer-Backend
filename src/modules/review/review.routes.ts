import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { generateReviewHandler, getReviewHandler, saveReviewHandler } from "./review.controllers.js";

export const reviewRouter = Router()

reviewRouter.get('/generate', authMiddleware, generateReviewHandler)
reviewRouter.get('/', authMiddleware, getReviewHandler)
reviewRouter.post('/save', authMiddleware, saveReviewHandler)