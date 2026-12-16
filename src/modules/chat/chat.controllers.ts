import { asyncHandler } from "../../utils/asyncHandler.js";
import { type Request, type Response } from 'express';
import { buildReviewContext } from "../review/review.services.js";
import { invokeChatAgent } from "../../agents/chat_agent/agent.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";


export const handleReviewChat = asyncHandler(async (req:Request, res:Response)=>{
    const { prId } = req.query as { prId:string }
    const { message } = req.body
    if(!prId || !message) throw new ApiError(400,`prId or message is missing in request body`)

    const reviewContext = await buildReviewContext(prId)
    
    const agentResponse = await invokeChatAgent({
        userId: req.user.userId,
        prId,
        reviewContext,
        input:message,
    })

    if(!agentResponse) throw new Error('Something went wrong in AI Chat....')
    return res.status(200).json(new ApiResponse(200,agentResponse,'Response generated successfully'))
})