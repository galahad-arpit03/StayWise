CREATE TYPE "public"."assignment_role" AS ENUM('owner', 'manager', 'warden', 'tenant');--> statement-breakpoint
CREATE TYPE "public"."contact_kind" AS ENUM('email', 'phone');--> statement-breakpoint
CREATE TYPE "public"."late_fee_kind" AS ENUM('none', 'fixed', 'per_day');--> statement-breakpoint
CREATE TYPE "public"."property_gender" AS ENUM('men', 'women', 'any');--> statement-breakpoint
CREATE TYPE "public"."property_status" AS ENUM('pending', 'active', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."room_type" AS ENUM('single', 'double', 'triple');--> statement-breakpoint
CREATE TABLE "assignment_permissions" (
	"assignment_id" uuid NOT NULL,
	"permission" text NOT NULL,
	"allowed" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_permissions_pkey" PRIMARY KEY("assignment_id","permission")
);
--> statement-breakpoint
ALTER TABLE "assignment_permissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"pg_id" uuid,
	"role" "assignment_role" NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignments_owner_has_no_pg" CHECK (("assignments"."role" = 'owner') = ("assignments"."pg_id" is null))
);
--> statement-breakpoint
ALTER TABLE "assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "beds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	"label" text NOT NULL,
	"blocked_reason" text,
	"blocked_at" timestamp with time zone,
	"vacant_since" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "beds_room_label_key" UNIQUE("room_id","label"),
	CONSTRAINT "beds_blocked_has_reason" CHECK (("beds"."blocked_at" is null) = ("beds"."blocked_reason" is null))
);
--> statement-breakpoint
ALTER TABLE "beds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "contact_kind" NOT NULL,
	"value" text NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contacts_user_kind_value_key" UNIQUE("user_id","kind","value"),
	CONSTRAINT "contacts_value_format" CHECK (("contacts"."kind" = 'email' and "contacts"."value" = lower("contacts"."value") and "contacts"."value" ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') or ("contacts"."kind" = 'phone' and "contacts"."value" ~ '^[+][1-9][0-9]{7,14}$'))
);
--> statement-breakpoint
ALTER TABLE "contacts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invitation_pgs" (
	"invitation_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"owner_account_id" uuid NOT NULL,
	CONSTRAINT "invitation_pgs_pkey" PRIMARY KEY("invitation_id","pg_id")
);
--> statement-breakpoint
ALTER TABLE "invitation_pgs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"role" "assignment_role" NOT NULL,
	"name" text NOT NULL,
	"contact_kind" "contact_kind" NOT NULL,
	"contact_value" text NOT NULL,
	"permissions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" uuid,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_token_hash_key" UNIQUE("token_hash"),
	CONSTRAINT "invitations_id_owner_key" UNIQUE("id","owner_account_id"),
	CONSTRAINT "invitations_token_hash_format" CHECK ("invitations"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "invitations_not_owner" CHECK ("invitations"."role" <> 'owner'),
	CONSTRAINT "invitations_accepted_by" CHECK (("invitations"."accepted_at" is null) = ("invitations"."accepted_by" is null)),
	CONSTRAINT "invitations_one_outcome" CHECK ("invitations"."accepted_at" is null or "invitations"."cancelled_at" is null)
);
--> statement-breakpoint
ALTER TABLE "invitations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "owner_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "owner_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pgs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"area" text NOT NULL,
	"city" text NOT NULL,
	"address" text NOT NULL,
	"phone" text,
	"gender" "property_gender" DEFAULT 'any' NOT NULL,
	"status" "property_status" DEFAULT 'pending' NOT NULL,
	"status_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pgs_owner_code_key" UNIQUE("owner_account_id","code"),
	CONSTRAINT "pgs_id_owner_key" UNIQUE("id","owner_account_id"),
	CONSTRAINT "pgs_code_format" CHECK ("pgs"."code" ~ '^[A-Z0-9]{1,6}$')
);
--> statement-breakpoint
ALTER TABLE "pgs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "property_settings" (
	"pg_id" uuid PRIMARY KEY NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"upi_id" text,
	"due_day" integer DEFAULT 5 NOT NULL,
	"notice_days" integer DEFAULT 30 NOT NULL,
	"late_fee_kind" "late_fee_kind" DEFAULT 'none' NOT NULL,
	"late_fee_amount" bigint DEFAULT 0 NOT NULL,
	"late_fee_max" bigint DEFAULT 0 NOT NULL,
	"rules" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "property_settings_due_day" CHECK ("property_settings"."due_day" between 1 and 28),
	CONSTRAINT "property_settings_notice_days" CHECK ("property_settings"."notice_days" between 0 and 365),
	CONSTRAINT "property_settings_late_fee" CHECK (("property_settings"."late_fee_kind" = 'none' and "property_settings"."late_fee_amount" = 0 and "property_settings"."late_fee_max" = 0) or ("property_settings"."late_fee_kind" = 'fixed' and "property_settings"."late_fee_amount" > 0 and "property_settings"."late_fee_max" = 0) or ("property_settings"."late_fee_kind" = 'per_day' and "property_settings"."late_fee_amount" > 0 and "property_settings"."late_fee_max" >= "property_settings"."late_fee_amount"))
);
--> statement-breakpoint
ALTER TABLE "property_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_account_id" uuid NOT NULL,
	"pg_id" uuid NOT NULL,
	"floor" integer NOT NULL,
	"number" text NOT NULL,
	"type" "room_type" NOT NULL,
	"ac" boolean DEFAULT false NOT NULL,
	"rent" bigint NOT NULL,
	"deposit" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_pg_number_key" UNIQUE("pg_id","number"),
	CONSTRAINT "rooms_id_pg_owner_key" UNIQUE("id","pg_id","owner_account_id"),
	CONSTRAINT "rooms_money" CHECK ("rooms"."rent" > 0 and "rooms"."deposit" >= 0)
);
--> statement-breakpoint
ALTER TABLE "rooms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"password_hash" text,
	"locale" text DEFAULT 'en' NOT NULL,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "assignment_permissions" ADD CONSTRAINT "assignment_permissions_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_owner_account_id_owner_accounts_id_fk" FOREIGN KEY ("owner_account_id") REFERENCES "public"."owner_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_revoked_by_users_id_fk" FOREIGN KEY ("revoked_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_pg_fk" FOREIGN KEY ("pg_id","owner_account_id") REFERENCES "public"."pgs"("id","owner_account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "beds" ADD CONSTRAINT "beds_room_fk" FOREIGN KEY ("room_id","pg_id","owner_account_id") REFERENCES "public"."rooms"("id","pg_id","owner_account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_pgs" ADD CONSTRAINT "invitation_pgs_invitation_fk" FOREIGN KEY ("invitation_id","owner_account_id") REFERENCES "public"."invitations"("id","owner_account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_pgs" ADD CONSTRAINT "invitation_pgs_pg_fk" FOREIGN KEY ("pg_id","owner_account_id") REFERENCES "public"."pgs"("id","owner_account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_owner_account_id_owner_accounts_id_fk" FOREIGN KEY ("owner_account_id") REFERENCES "public"."owner_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_accepted_by_users_id_fk" FOREIGN KEY ("accepted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pgs" ADD CONSTRAINT "pgs_owner_account_id_owner_accounts_id_fk" FOREIGN KEY ("owner_account_id") REFERENCES "public"."owner_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_settings" ADD CONSTRAINT "property_settings_pg_fk" FOREIGN KEY ("pg_id","owner_account_id") REFERENCES "public"."pgs"("id","owner_account_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_pg_fk" FOREIGN KEY ("pg_id","owner_account_id") REFERENCES "public"."pgs"("id","owner_account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_active_owner_key" ON "assignments" USING btree ("user_id","owner_account_id") WHERE "assignments"."pg_id" is null and "assignments"."revoked_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_active_pg_role_key" ON "assignments" USING btree ("user_id","pg_id","role") WHERE "assignments"."pg_id" is not null and "assignments"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "assignments_owner_idx" ON "assignments" USING btree ("owner_account_id");--> statement-breakpoint
CREATE INDEX "assignments_pg_idx" ON "assignments" USING btree ("pg_id");--> statement-breakpoint
CREATE INDEX "beds_pg_idx" ON "beds" USING btree ("pg_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contacts_verified_value_key" ON "contacts" USING btree ("kind","value") WHERE "contacts"."verified_at" is not null;--> statement-breakpoint
CREATE INDEX "invitations_owner_idx" ON "invitations" USING btree ("owner_account_id");