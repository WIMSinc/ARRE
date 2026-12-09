CREATE TABLE "calendar_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"start_time" timestamp NOT NULL,
	"end_time" timestamp,
	"event_type" text DEFAULT 'tour' NOT NULL,
	"property_id" integer,
	"lead_id" integer,
	"attendees" jsonb,
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "deals" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"property_id" integer,
	"lead_id" integer,
	"stage" text DEFAULT 'prospect' NOT NULL,
	"value" integer,
	"probability" integer DEFAULT 0,
	"notes" text,
	"user_id" integer NOT NULL,
	"expected_close_date" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"property_id" integer,
	"project_id" integer,
	"url" text,
	"file_size" text,
	"signature_status" text DEFAULT 'none',
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"company" text,
	"status" text DEFAULT 'new' NOT NULL,
	"source" text,
	"property_id" integer,
	"notes" text,
	"user_id" integer NOT NULL,
	"last_contacted_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"deal_id" integer,
	"buyer_name" text NOT NULL,
	"amount" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" text,
	"terms" text,
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "open_house_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"property_id" integer NOT NULL,
	"host_id" integer NOT NULL,
	"scheduled_at" timestamp,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"attendee_count" integer DEFAULT 0,
	"max_attendees" integer DEFAULT 50,
	"recording_url" text,
	"notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"plan" text DEFAULT 'starter' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"current_period_end" text,
	"cancel_at_period_end" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tour_annotations" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"author_name" text NOT NULL,
	"content" text NOT NULL,
	"room_label" text,
	"x_pos" real,
	"y_pos" real,
	"created_at" timestamp DEFAULT now()
);
