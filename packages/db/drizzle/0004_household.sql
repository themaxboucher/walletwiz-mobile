CREATE TABLE "household" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"starts_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "household_invite" (
	"user_id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "household_invite_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "household_member" (
	"user_id" text PRIMARY KEY NOT NULL,
	"household_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settlement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"paid_by" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlement_amount_positive" CHECK ("settlement"."amount_cents" > 0)
);
--> statement-breakpoint
ALTER TABLE "transaction" ALTER COLUMN "category_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "category" ADD COLUMN "shared_id" uuid;--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "household_id" uuid;--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "created_by" text;--> statement-breakpoint
UPDATE "transaction" SET "created_by" = "paid_by";--> statement-breakpoint
ALTER TABLE "transaction" ALTER COLUMN "created_by" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "transaction_share" ADD COLUMN "category_id" uuid;--> statement-breakpoint
UPDATE "transaction_share" SET "category_id" = "transaction"."category_id" FROM "transaction" WHERE "transaction"."id" = "transaction_share"."transaction_id";--> statement-breakpoint
ALTER TABLE "transaction_share" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "household_invite" ADD CONSTRAINT "household_invite_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_member" ADD CONSTRAINT "household_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_member" ADD CONSTRAINT "household_member_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement" ADD CONSTRAINT "settlement_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement" ADD CONSTRAINT "settlement_paid_by_user_id_fk" FOREIGN KEY ("paid_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "household_member_household_id_idx" ON "household_member" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "settlement_household_id_idx" ON "settlement" USING btree ("household_id");--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_share" ADD CONSTRAINT "transaction_share_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_household_id_idx" ON "transaction" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "transaction_share_category_id_idx" ON "transaction_share" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_user_shared_unique" UNIQUE("user_id","shared_id");