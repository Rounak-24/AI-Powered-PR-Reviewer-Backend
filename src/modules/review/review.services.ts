import type { IPullRequestData } from "../../types/interfaces.js";
import type { StateObject } from "../../agents/reviewer_agent/utils/state.js";
import { invokeReviewAgent } from "../../agents/reviewer_agent/agent.js";
import { db } from "../../db/index.js";
import { reviews } from "../../db/schema/reviews.js";
import { eq } from "drizzle-orm";
import { redis } from "../../config/redis.js";
import type { Review } from "../../agents/reviewer_agent/utils/output_schema.js";


export const generateAgentReview = async (data:IPullRequestData, userId:string)=>{

    const initialState:StateObject = {
        metadata:{
            prId: data.id,
            issues: data.issues,
            title: data.title,
            body: data.description ?? '',
            prNumber: data.number,
            headSha: data.headSha,
            baseSha: data.baseSha,
            sourceBranch: data.sourceBranch,
            targetBranch: data.targetBranch
        },
        fileChanges: data.fileChanges.map((fileChange)=>{
            return {
                sha: fileChange.sha,
                filename: fileChange.filename,
                status: fileChange.status,
                changes: fileChange.changes,
                patch: fileChange.patch,
                prev_filename: fileChange.prev_filename
            }
        })
    }

    const review = await invokeReviewAgent(userId, initialState)
    await redis.set(`pr_review:${data.id}`,JSON.stringify(review),'EX',60*60*2)
    return review
}

export const reviewInCache = async (prId:string)=>{
    return JSON.parse(await redis.get(`pr_review:${prId}`) as string) as Review
}

export const reviewInDB = async (prId:string)=>{
    console.log(`Searching pr:${prId} review data in DB....`)
    return (await db
    .select({
        summary: reviews.summary,
        findings: reviews.findings,
        prHygiene: reviews.prHygiene,
        verdict: reviews.verdict,
        createdAt: reviews.createdAt,
        breakingChanges: reviews.breakingChanges
    })
    .from(reviews)
    .where(eq(reviews.pullRequestId, prId)))[0]
}

export const getReviewByPrId = async (prId:string)=>{
    return await reviewInCache(prId) || await reviewInDB(prId)
}


export const saveReview = async (prId:string)=>{
    const review:Review = JSON.parse( await redis.get(`pr_review:${prId}`) as string )

    await db.insert(reviews).values({
        pullRequestId: prId,
        summary: review.summary,
        prHygiene: review.prHygiene ?? {},
        findings: review.findings,
        breakingChanges: review.breakingChanges,
        verdict: review.verdict
    })
    return review
}