import { tool, type ToolRuntime } from '@langchain/core/tools'
import { z } from 'zod';
import { ChatState } from './utils/state.js';
import { getDiffByPrId, getFileChangesByPrId } from '../../modules/pr/pr.services.js';
import { getReviewByPrId } from '../../modules/review/review.services.js';

export const listChangedFiles = tool(
    async (_input, runtime:ToolRuntime<typeof ChatState.State>)=>{
        return await getFileChangesByPrId(runtime.state.prId)
    },
    {
        name: "list_changed_files",
        description: "List all files changed in this PR with status and line counts.",
        schema: z.object({}),
    }
)

export const getDiff = tool(
    async ({filename}, runtime:ToolRuntime<typeof ChatState.State>)=>{
        return await getDiffByPrId(runtime.state.prId, filename)
    },
    {
        name: "get_diff",
        description: "Get the numbered diff for one changed file in this PR. ':' marks unchanged lines, '+' added, '-' removed.",
        schema: z.object({ filename: z.string() }),
    }
)


export const getFinding = tool(
    async ({findingId}, runtime:ToolRuntime<typeof ChatState.State>)=>{
        const findings = (await getReviewByPrId(runtime.state.prId)).findings

        return findings.map((f)=>{
            if(f.id===findingId) return f
        })
    },
    {
        name: "get_finding",
        description:"Get the full details of one finding in this review (file, line, severity, confidence, message, suggested fix, status). Call this before explaining a finding.",
        schema: z.object({ findingId: z.string().describe("Finding id, for example 'f3'") }),
    }
)

export const listFindings = tool(
    async ({severity, status}, runtime:ToolRuntime<typeof ChatState.State>)=>{
        const findings = (await getReviewByPrId(runtime.state.prId)).findings

        const severityRank = { blocker: 0, warning: 1, nit: 2 } as const

        const filtered = findings
            .filter((f) => (severity ? f.severity === severity : true))
            .filter((f) => (status ? f.status === status : true))
            .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])

        if (filtered.length===0){
            const applied = [
                severity ? `severity=${severity}` : null,
                status ? `status=${status}` : null,
            ].filter(Boolean).join(", ")

            return `No findings match ${applied || "the filters"}. The review has ${findings.length} findings in total.`
        }

        return JSON.stringify({
            total: findings.length,
            returned: filtered.length,
            findings: filtered.map((f) => ({
                id: f.id,
                severity: f.severity,
                status: f.status,
                location: `${f.file}:${f.line}`,
                message: f.message,
            })),
        })
    },
    {
        name: "list_findings",
        description: "List findings in this review, optionally filtered by severity or status. Returns short summaries only.",
        schema: z.object({
            severity: z.enum(["blocker", "warning", "nit"]).nullable(),
            status: z.enum(["open", "resolved", "dismissed"]).nullable(),
        })
    }
)


export const tools = [getDiff, listChangedFiles, listFindings, getFinding]