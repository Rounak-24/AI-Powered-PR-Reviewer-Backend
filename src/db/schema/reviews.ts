import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { pullRequests } from "./pullRequests.js";

export const reviews = pgTable(
    'reviews',
    {
        id: uuid('id').defaultRandom().primaryKey(),

        pullRequestId: uuid('pull_request_id')
        .references(()=>pullRequests.id,{ onDelete:'cascade' })
        .notNull(),

        summary: jsonb('review_summary')
        .$type<Record<string, any>>()
        .notNull(),

        findings: jsonb('findings')
        .$type<(Record<string, any>)[]>()
        .default([]),

        breakingChanges: text('breaking_changes').array().default([]),

        prHygiene: jsonb('pr_hygiene')
        .$type<Record<string, any>>()
        .notNull(),

        verdict: jsonb('verdict')
        .$type<Record<string, any>>()
        .notNull(),

        createdAt: timestamp('created_at', {withTimezone:true}).defaultNow().notNull(),
        updatedAt: timestamp('updated_at', {withTimezone:true})
        .defaultNow()
        .$onUpdate(()=>new Date())
        .notNull()
    }
)