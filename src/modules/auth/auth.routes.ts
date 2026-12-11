import { Router } from 'express'
import { githubCallbackHandler, githubLoginHandler, logoutHandler } from './auth.controller.js';
import { authMiddleware } from '../../middlewares/auth.middleware.js';

export const authRouter = Router()

authRouter.get("/login/github", githubLoginHandler)
authRouter.get("/callback", githubCallbackHandler)
authRouter.get("/logout", authMiddleware, logoutHandler)