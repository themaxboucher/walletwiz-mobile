ALTER TABLE "store" RENAME TO "merchant";--> statement-breakpoint
ALTER TABLE "transaction" RENAME COLUMN "store_id" TO "merchant_id";--> statement-breakpoint
ALTER TABLE "receipt" RENAME COLUMN "store_name" TO "merchant_name";--> statement-breakpoint
ALTER TABLE "merchant" DROP CONSTRAINT "store_user_name_unique";--> statement-breakpoint
ALTER TABLE "merchant" DROP CONSTRAINT "store_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction" DROP CONSTRAINT "transaction_store_id_store_id_fk";
--> statement-breakpoint
ALTER TABLE "merchant" ADD COLUMN "domain" text;--> statement-breakpoint
ALTER TABLE "receipt" ADD COLUMN "merchant_domain" text;--> statement-breakpoint
ALTER TABLE "merchant" ADD CONSTRAINT "merchant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_merchant_id_merchant_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchant"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "merchant" ADD CONSTRAINT "merchant_user_name_unique" UNIQUE("user_id","normalized_name");