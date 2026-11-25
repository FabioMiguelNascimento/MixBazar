ALTER TABLE "rate_limit" ADD COLUMN "id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "rate_limit" ADD CONSTRAINT "rate_limit_id_unique" UNIQUE("id");