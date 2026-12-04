CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"review_summary" jsonb NOT NULL,
	"findings" jsonb DEFAULT '[]',
	"breaking_changes" text[] DEFAULT '{}'::text[],
	"pr_hygiene" jsonb NOT NULL,
	"verdict" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
