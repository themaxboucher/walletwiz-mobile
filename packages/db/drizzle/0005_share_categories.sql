ALTER TABLE "store" DROP CONSTRAINT "store_last_category_id_category_id_fk";
--> statement-breakpoint
ALTER TABLE "transaction" DROP CONSTRAINT "transaction_category_id_category_id_fk";
--> statement-breakpoint
DROP INDEX "transaction_category_id_idx";--> statement-breakpoint
ALTER TABLE "store" DROP COLUMN "last_category_id";--> statement-breakpoint
ALTER TABLE "store" DROP COLUMN "last_used_at";--> statement-breakpoint
ALTER TABLE "transaction" DROP COLUMN "category_id";