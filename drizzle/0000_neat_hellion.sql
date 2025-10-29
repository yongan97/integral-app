CREATE TABLE "files" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"hash" text NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"storage_key" text,
	CONSTRAINT "files_hash_unique" UNIQUE("hash")
);
--> statement-breakpoint
CREATE TABLE "instruments_map" (
	"instrument_key" text PRIMARY KEY NOT NULL,
	"symbol" text NOT NULL,
	"market" text NOT NULL,
	"isin" text,
	"currency" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "positions_normalized" (
	"id" serial PRIMARY KEY NOT NULL,
	"file_id" integer NOT NULL,
	"instrument_key" text NOT NULL,
	"symbol" text,
	"market" text,
	"isin" text,
	"qty" numeric(20, 8) NOT NULL,
	"price" numeric(20, 8),
	"currency" text NOT NULL,
	"as_of_date" timestamp with time zone,
	"source_row_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "positions_raw" (
	"id" serial PRIMARY KEY NOT NULL,
	"file_id" integer NOT NULL,
	"row_index" integer NOT NULL,
	"json_raw" jsonb NOT NULL,
	"parsed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "positions_normalized" ADD CONSTRAINT "positions_normalized_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "positions_normalized" ADD CONSTRAINT "positions_normalized_instrument_key_instruments_map_instrument_key_fk" FOREIGN KEY ("instrument_key") REFERENCES "public"."instruments_map"("instrument_key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "positions_raw" ADD CONSTRAINT "positions_raw_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "files_hash_idx" ON "files" USING btree ("hash");--> statement-breakpoint
CREATE INDEX "positions_normalized_file_id_idx" ON "positions_normalized" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "positions_normalized_instrument_key_idx" ON "positions_normalized" USING btree ("instrument_key");--> statement-breakpoint
CREATE INDEX "positions_normalized_symbol_market_idx" ON "positions_normalized" USING btree ("symbol","market");