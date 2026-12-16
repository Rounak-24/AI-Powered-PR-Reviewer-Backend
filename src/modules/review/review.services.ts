import type { IPullRequestData } from "../../types/interfaces.js";
import type { StateObject } from "../../agents/reviewer_agent/utils/state.js";
import { invokeReviewAgent } from "../../agents/reviewer_agent/agent.js";
import { db } from "../../db/index.js";
import { reviews } from "../../db/schema/reviews.js";
import { eq } from "drizzle-orm";
import { redis } from "../../config/redis.js";
import type { Review } from "../../agents/reviewer_agent/utils/output_schema.js";
import { getPRById } from "../pr/pr.services.js";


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
    const data = (await db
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

    if(data) await redis.set(`pr_review:${prId}`,JSON.stringify(data),"EX",60*60)
    console.log(`pr:${prId} review data has been cached....`)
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


export const buildReviewContext = async (prId:string)=>{
    const pr = await getPRById(prId)
    const review = await getReviewByPrId(prId)

    const open = review.findings.filter((f) => f.status === "open");
    const severityLine = (["blocker", "warning", "nit"] as const)
        .map((s) => `${open.filter((f) => f.severity === s).length} ${s}`)
        .join(", ")

    const findingLines = review.findings
    .map(
      (f) =>
        `${f.id} | ${f.severity} | ${f.category} | ${f.file}:${f.line} | ${f.confidence} confidence | ${f.status} | ${f.message}`
    )
    .join("\n")

    const shownFiles = pr.fileChanges.slice(0, 30)
    const fileLines = shownFiles
        .map((f) => `${f.filename} (${f.status} +${f.additions} -${f.deletions}${f.patch ? "" : ", not reviewed: no patch"})`)
        .join("\n");
    const moreFiles = pr.fileChanges.length > 30 ? `\n(+${pr.fileChanges.length - 30} more files)` : ""

    const text = [
        `PR #${pr.number}: ${pr.title} (${pr.sourceBranch} -> ${pr.targetBranch})`,
        `Description: ${pr.description || "(empty)"}`,
        ``,
        `Verdict: ${review.verdict.decision}. Risk: ${review.summary.riskLevel}.`,
        `Summary: ${review.summary.description}`,
        review.verdict.topPriorities?.length ? `Top priorities: ${review.verdict.topPriorities.join("; ")}` : "",
        review.breakingChanges?.length ? `Breaking changes: ${review.breakingChanges.join("; ")}` : "",
        review.prHygiene?.notes?.length ? `PR hygiene: ${review.prHygiene.notes.join("; ")}` : "",
        ``,
        `Open findings: ${severityLine}. Total findings: ${review.findings?.length}.`,
        findingLines || "(no findings)",
        ``,
        `Changed files:`,
        fileLines + moreFiles,
    ]
    .filter((l) => l !== "")
    .join("\n")

    return `<review_context>\n${text}\n</review_context>`
}