CREATE TABLE "receipt" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"status" text NOT NULL,
	"transaction_id" uuid,
	"page_keys" text[] NOT NULL,
	"processing_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"failure_message" text,
	"model" text,
	"raw_output" text,
	"store_name" text,
	"date" date,
	"suggested_category_id" uuid,
	"discount_cents" integer DEFAULT 0 NOT NULL,
	"tax_cents" integer DEFAULT 0 NOT NULL,
	"fees_cents" integer DEFAULT 0 NOT NULL,
	"total_cents" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "receipt_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "receipt_saved_has_transaction" CHECK (("receipt"."status" = 'saved') = ("receipt"."transaction_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "receipt_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"receipt_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"raw_name" text,
	"name" text NOT NULL,
	"sub_category" text NOT NULL,
	"quantity" numeric(10, 3) NOT NULL,
	"total_cents" integer NOT NULL,
	"discount_cents" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_suggested_category_id_category_id_fk" FOREIGN KEY ("suggested_category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_item" ADD CONSTRAINT "receipt_item_receipt_id_receipt_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."receipt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "receipt_user_status_idx" ON "receipt" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "receipt_item_receipt_id_idx" ON "receipt_item" USING btree ("receipt_id","position");