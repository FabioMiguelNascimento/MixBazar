CREATE TABLE "import_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"data_type" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text,
	"file_size" integer,
	"checksum" text,
	"actor_id" text NOT NULL,
	"status" text DEFAULT 'RECEIVED' NOT NULL,
	"inserted_count" integer DEFAULT 0 NOT NULL,
	"updated_count" integer DEFAULT 0 NOT NULL,
	"ignored_count" integer DEFAULT 0 NOT NULL,
	"rejected_count" integer DEFAULT 0 NOT NULL,
	"diagnostics" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	CONSTRAINT "import_runs_data_type_check" CHECK ("import_runs"."data_type" IN ('PRODUCTS', 'CUSTOMERS')),
	CONSTRAINT "import_runs_status_check" CHECK ("import_runs"."status" IN ('RECEIVED', 'VALIDATING', 'APPLIED', 'REJECTED', 'FAILED'))
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "external_source" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "external_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "external_source" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "external_id" text;--> statement-breakpoint
ALTER TABLE "import_runs" ADD CONSTRAINT "import_runs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_runs_data_type_idx" ON "import_runs" USING btree ("data_type");--> statement-breakpoint
CREATE INDEX "import_runs_status_idx" ON "import_runs" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "products_external_identity_idx" ON "products" USING btree ("external_source","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_external_identity_idx" ON "users" USING btree ("external_source","external_id");