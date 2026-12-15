


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;


CREATE TABLE public."__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL
);



CREATE TABLE public.audit_logs (
    "Id" uuid NOT NULL,
    actor_user_id uuid NOT NULL,
    action character varying(64) NOT NULL,
    entity_type character varying(32) NOT NULL,
    entity_id uuid NOT NULL,
    occurred_at_utc timestamp with time zone NOT NULL,
    previous_values jsonb NOT NULL,
    new_values jsonb NOT NULL,
    metadata jsonb NOT NULL
);



CREATE TABLE public.competitions (
    "Id" uuid NOT NULL,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    is_archived boolean DEFAULT false NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.external_media_references (
    "Id" uuid NOT NULL,
    media_item_id uuid NOT NULL,
    url character varying(2048) NOT NULL,
    provider_label character varying(100)
);



CREATE TABLE public.goalkeeper_match_stats (
    "Id" uuid NOT NULL,
    match_report_id uuid NOT NULL,
    player_match_appearance_id uuid NOT NULL,
    saves integer,
    goals_conceded integer,
    clean_sheet boolean,
    penalty_saves integer,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.import_jobs (
    "Id" uuid NOT NULL,
    team_id uuid NOT NULL,
    match_id uuid,
    stored_file_id uuid NOT NULL,
    import_type character varying(32) NOT NULL,
    source_system character varying(16) NOT NULL,
    source_label character varying(100),
    file_format character varying(8) NOT NULL,
    status character varying(24) NOT NULL,
    description character varying(1000),
    created_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL,
    configuration_revision integer NOT NULL,
    validated_configuration_revision integer,
    validated_processor_key character varying(200),
    validated_processor_version character varying(100),
    validated_at_utc timestamp with time zone,
    preview_generated_at_utc timestamp with time zone,
    validation_completed_at_utc timestamp with time zone,
    total_row_count integer,
    preview_row_count integer,
    valid_row_count integer,
    invalid_row_count integer,
    warning_count integer,
    failure_code character varying(100),
    failure_message character varying(1000),
    result_summary_json jsonb NOT NULL,
    processing_operation character varying(16),
    processing_lease_id uuid,
    processing_started_at_utc timestamp with time zone,
    processing_requested_by_user_id uuid,
    processing_processor_key character varying(200),
    processing_processor_version character varying(100),
    confirmed_by_user_id uuid,
    confirmed_at_utc timestamp with time zone,
    cancelled_by_user_id uuid,
    cancelled_at_utc timestamp with time zone,
    preview_metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    training_session_id uuid
);



CREATE TABLE public.import_preview_columns (
    "Id" uuid NOT NULL,
    import_job_id uuid NOT NULL,
    ordinal integer NOT NULL,
    source_header character varying(500) NOT NULL,
    normalized_header character varying(500) NOT NULL,
    detected_data_type character varying(100)
);



CREATE TABLE public.import_preview_rows (
    "Id" uuid NOT NULL,
    import_job_id uuid NOT NULL,
    source_row_number integer NOT NULL,
    values_json jsonb NOT NULL
);



CREATE TABLE public.import_validation_issues (
    "Id" uuid NOT NULL,
    import_job_id uuid NOT NULL,
    severity character varying(8) NOT NULL,
    code character varying(100) NOT NULL,
    message character varying(1000) NOT NULL,
    source_row_number integer,
    column_key character varying(500),
    metadata_json jsonb NOT NULL,
    created_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.injury_record_revisions (
    "Id" uuid NOT NULL,
    injury_record_id uuid NOT NULL,
    revision_number integer NOT NULL,
    body_area character varying(200),
    diagnosis character varying(500),
    restricted_notes character varying(4000),
    recorded_by_user_id uuid NOT NULL,
    recorded_at_utc timestamp with time zone NOT NULL,
    created_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.injury_records (
    "Id" uuid NOT NULL,
    player_id uuid NOT NULL,
    team_id uuid NOT NULL,
    occurred_on date NOT NULL,
    status character varying(16) NOT NULL,
    current_revision_id uuid NOT NULL,
    created_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    resolved_on date,
    resolved_by_user_id uuid,
    resolved_at_utc timestamp with time zone
);



CREATE TABLE public.match_lineup_entries (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    player_id uuid NOT NULL,
    role character varying(16) NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.match_lineups (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    formation character varying(32),
    captain_player_id uuid,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.match_reports (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    status character varying(24) NOT NULL,
    created_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL,
    submitted_by_user_id uuid,
    submitted_at_utc timestamp with time zone,
    verified_by_user_id uuid,
    verified_at_utc timestamp with time zone,
    last_correction_requested_by_user_id uuid,
    last_correction_requested_at_utc timestamp with time zone,
    last_correction_reason character varying(1000),
    archived_by_user_id uuid,
    archived_at_utc timestamp with time zone,
    applied_tracking_level character varying(16)
);



CREATE TABLE public.match_substitutions (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    player_out_id uuid NOT NULL,
    player_in_id uuid NOT NULL,
    minute integer NOT NULL,
    stoppage_time_minute integer,
    sequence integer NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.matches (
    "Id" uuid NOT NULL,
    season_id uuid NOT NULL,
    competition_id uuid NOT NULL,
    team_id uuid NOT NULL,
    opponent_id uuid NOT NULL,
    venue_id uuid,
    kickoff_at_utc timestamp with time zone NOT NULL,
    round character varying(80),
    location_type character varying(16) NOT NULL,
    status character varying(16) NOT NULL,
    team_score integer,
    opponent_score integer,
    is_archived boolean DEFAULT false NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.media_assets (
    "Id" uuid NOT NULL,
    media_item_id uuid NOT NULL,
    stored_file_id uuid NOT NULL
);



CREATE TABLE public.media_items (
    "Id" uuid NOT NULL,
    team_id uuid NOT NULL,
    source_type character varying(24) NOT NULL,
    category character varying(16) NOT NULL,
    title character varying(200) NOT NULL,
    description character varying(2000),
    created_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL,
    is_archived boolean NOT NULL,
    archived_at_utc timestamp with time zone,
    archived_by_user_id uuid,
    CONSTRAINT ck_media_items_archive CHECK ((((is_archived = false) AND (archived_at_utc IS NULL) AND (archived_by_user_id IS NULL)) OR ((is_archived = true) AND (archived_at_utc IS NOT NULL) AND (archived_by_user_id IS NOT NULL))))
);



CREATE TABLE public.media_match_links (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    media_item_id uuid NOT NULL,
    linked_by_user_id uuid NOT NULL,
    linked_at_utc timestamp with time zone NOT NULL,
    unlinked_by_user_id uuid,
    unlinked_at_utc timestamp with time zone
);



CREATE TABLE public.media_match_report_links (
    "Id" uuid NOT NULL,
    match_report_id uuid NOT NULL,
    media_item_id uuid NOT NULL,
    linked_by_user_id uuid NOT NULL,
    linked_at_utc timestamp with time zone NOT NULL,
    unlinked_by_user_id uuid,
    unlinked_at_utc timestamp with time zone
);



CREATE TABLE public.media_player_links (
    "Id" uuid NOT NULL,
    player_id uuid NOT NULL,
    media_item_id uuid NOT NULL,
    linked_by_user_id uuid NOT NULL,
    linked_at_utc timestamp with time zone NOT NULL,
    unlinked_by_user_id uuid,
    unlinked_at_utc timestamp with time zone
);



CREATE TABLE public.opponents (
    "Id" uuid NOT NULL,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    is_archived boolean DEFAULT false NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.physical_metric_values (
    "Id" uuid NOT NULL,
    physical_workload_revision_id uuid NOT NULL,
    metric_code character varying(100) NOT NULL,
    value numeric(18,6) NOT NULL,
    unit_code text NOT NULL,
    threshold_value numeric(18,6),
    threshold_unit_code text,
    threshold_direction text,
    threshold_scope text,
    method_key character varying(200),
    method_version character varying(100)
);



CREATE TABLE public.physical_workload_revisions (
    "Id" uuid NOT NULL,
    player_physical_workload_id uuid CONSTRAINT physical_workload_revisions_player_physical_workload_i_not_null NOT NULL,
    revision_number integer NOT NULL,
    source_kind text NOT NULL,
    import_job_id uuid,
    source_system character varying(100),
    processor_key character varying(200),
    processor_version character varying(100),
    recorded_by_user_id uuid NOT NULL,
    recorded_at_utc timestamp with time zone NOT NULL,
    created_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.player_availabilities (
    "Id" uuid NOT NULL,
    player_id uuid NOT NULL,
    team_id uuid NOT NULL,
    current_revision_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.player_availability_revisions (
    "Id" uuid NOT NULL,
    player_availability_id uuid NOT NULL,
    revision_number integer NOT NULL,
    status character varying(16) NOT NULL,
    effective_on date NOT NULL,
    expected_return_on date,
    coach_visible_note character varying(300),
    recorded_by_user_id uuid NOT NULL,
    recorded_at_utc timestamp with time zone NOT NULL,
    created_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.player_match_appearances (
    "Id" uuid NOT NULL,
    match_id uuid NOT NULL,
    player_id uuid NOT NULL,
    minutes_played integer NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.player_match_stats (
    "Id" uuid NOT NULL,
    match_report_id uuid NOT NULL,
    player_match_appearance_id uuid NOT NULL,
    goals integer,
    assists integer,
    yellow_cards integer,
    red_cards integer,
    shots integer,
    shots_on_target integer,
    passes_attempted integer,
    passes_completed integer,
    key_passes integer,
    duels_attempted integer,
    duels_won integer,
    fouls_committed integer,
    fouls_won integer,
    offsides integer,
    ball_recoveries integer,
    possession_losses integer,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.player_physical_workloads (
    "Id" uuid NOT NULL,
    team_id uuid NOT NULL,
    player_id uuid NOT NULL,
    occurred_on date NOT NULL,
    training_session_participant_id uuid,
    player_match_appearance_id uuid,
    current_revision_id uuid,
    created_at_utc timestamp with time zone NOT NULL,
    CONSTRAINT ck_workload_exactly_one_context CHECK (((training_session_participant_id IS NOT NULL) <> (player_match_appearance_id IS NOT NULL)))
);



CREATE TABLE public.player_team_assignments (
    "Id" uuid NOT NULL,
    player_id uuid NOT NULL,
    team_id uuid NOT NULL,
    start_date date NOT NULL,
    end_date date,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.players (
    "Id" uuid NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    preferred_name character varying(100),
    date_of_birth date,
    status character varying(16) NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.seasons (
    "Id" uuid NOT NULL,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    is_archived boolean DEFAULT false NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.staff_access_profiles (
    "UserId" uuid NOT NULL,
    "PrimaryRole" character varying(32) NOT NULL,
    "CanVerifyReports" boolean DEFAULT false NOT NULL,
    "CanImportData" boolean DEFAULT false NOT NULL,
    "CanViewMedicalDetails" boolean DEFAULT false NOT NULL,
    created_utc timestamp with time zone NOT NULL,
    updated_utc timestamp with time zone,
    display_name character varying(120) DEFAULT ''::character varying NOT NULL,
    team_scope_type character varying(32) DEFAULT 'ALL_TEAMS'::character varying NOT NULL
);



CREATE TABLE public.staff_team_scopes (
    "UserId" uuid NOT NULL,
    "TeamId" uuid NOT NULL,
    created_utc timestamp with time zone NOT NULL
);



CREATE TABLE public.staff_user_claims (
    "Id" integer NOT NULL,
    "UserId" uuid NOT NULL,
    "ClaimType" text,
    "ClaimValue" text
);



ALTER TABLE public.staff_user_claims ALTER COLUMN "Id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public."staff_user_claims_Id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE public.staff_user_logins (
    "LoginProvider" text NOT NULL,
    "ProviderKey" text NOT NULL,
    "ProviderDisplayName" text,
    "UserId" uuid NOT NULL
);



CREATE TABLE public.staff_user_tokens (
    "UserId" uuid NOT NULL,
    "LoginProvider" text NOT NULL,
    "Name" text NOT NULL,
    "Value" text
);



CREATE TABLE public.staff_users (
    "Id" uuid NOT NULL,
    "AccountStatus" character varying(32) NOT NULL,
    "RequiresPasswordChange" boolean DEFAULT true NOT NULL,
    created_utc timestamp with time zone NOT NULL,
    updated_utc timestamp with time zone,
    "UserName" character varying(256),
    "NormalizedUserName" character varying(256),
    "Email" character varying(256),
    "NormalizedEmail" character varying(256),
    "EmailConfirmed" boolean NOT NULL,
    "PasswordHash" text,
    "SecurityStamp" text,
    "ConcurrencyStamp" text,
    "PhoneNumber" text,
    "PhoneNumberConfirmed" boolean NOT NULL,
    "TwoFactorEnabled" boolean NOT NULL,
    "LockoutEnd" timestamp with time zone,
    "LockoutEnabled" boolean NOT NULL,
    "AccessFailedCount" integer NOT NULL
);



CREATE TABLE public.stored_files (
    "Id" uuid NOT NULL,
    storage_key character varying(512) NOT NULL,
    original_file_name character varying(255) NOT NULL,
    content_type character varying(255) NOT NULL,
    size_bytes bigint NOT NULL,
    uploaded_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    is_archived boolean NOT NULL,
    archived_at_utc timestamp with time zone,
    archived_by_user_id uuid,
    CONSTRAINT "CK_stored_files_archive_metadata_consistent" CHECK ((((is_archived = false) AND (archived_at_utc IS NULL) AND (archived_by_user_id IS NULL)) OR ((is_archived = true) AND (archived_at_utc IS NOT NULL) AND (archived_by_user_id IS NOT NULL)))),
    CONSTRAINT "CK_stored_files_size_bytes_positive" CHECK ((size_bytes > 0))
);



CREATE TABLE public.teams (
    "Id" uuid NOT NULL,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    tracking_level character varying(16) NOT NULL,
    status character varying(16) NOT NULL,
    display_order integer NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL,
    CONSTRAINT ck_teams_display_order_non_negative CHECK ((display_order >= 0))
);



CREATE TABLE public.training_session_participants (
    "Id" uuid NOT NULL,
    training_session_id uuid NOT NULL,
    player_id uuid NOT NULL,
    added_by_user_id uuid NOT NULL,
    added_at_utc timestamp with time zone NOT NULL,
    removed_by_user_id uuid,
    removed_at_utc timestamp with time zone
);



CREATE TABLE public.training_sessions (
    "Id" uuid NOT NULL,
    team_id uuid NOT NULL,
    session_date date NOT NULL,
    starts_at_utc timestamp with time zone,
    ends_at_utc timestamp with time zone,
    title character varying(200) NOT NULL,
    location character varying(200),
    description character varying(2000),
    status character varying(16) NOT NULL,
    created_by_user_id uuid NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL,
    completed_by_user_id uuid,
    completed_at_utc timestamp with time zone,
    cancelled_by_user_id uuid,
    cancelled_at_utc timestamp with time zone
);



CREATE TABLE public.venues (
    "Id" uuid NOT NULL,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    is_archived boolean DEFAULT false NOT NULL,
    created_at_utc timestamp with time zone NOT NULL,
    updated_at_utc timestamp with time zone NOT NULL
);



ALTER TABLE ONLY public."__EFMigrationsHistory"
    ADD CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId");



ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "PK_audit_logs" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.competitions
    ADD CONSTRAINT "PK_competitions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.external_media_references
    ADD CONSTRAINT "PK_external_media_references" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.goalkeeper_match_stats
    ADD CONSTRAINT "PK_goalkeeper_match_stats" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "PK_import_jobs" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.import_preview_columns
    ADD CONSTRAINT "PK_import_preview_columns" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.import_preview_rows
    ADD CONSTRAINT "PK_import_preview_rows" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.import_validation_issues
    ADD CONSTRAINT "PK_import_validation_issues" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.injury_record_revisions
    ADD CONSTRAINT "PK_injury_record_revisions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.injury_records
    ADD CONSTRAINT "PK_injury_records" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.match_lineup_entries
    ADD CONSTRAINT "PK_match_lineup_entries" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.match_lineups
    ADD CONSTRAINT "PK_match_lineups" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.match_reports
    ADD CONSTRAINT "PK_match_reports" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.match_substitutions
    ADD CONSTRAINT "PK_match_substitutions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "PK_matches" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.media_assets
    ADD CONSTRAINT "PK_media_assets" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.media_items
    ADD CONSTRAINT "PK_media_items" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.media_match_links
    ADD CONSTRAINT "PK_media_match_links" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.media_match_report_links
    ADD CONSTRAINT "PK_media_match_report_links" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.media_player_links
    ADD CONSTRAINT "PK_media_player_links" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.opponents
    ADD CONSTRAINT "PK_opponents" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.physical_metric_values
    ADD CONSTRAINT "PK_physical_metric_values" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.physical_workload_revisions
    ADD CONSTRAINT "PK_physical_workload_revisions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_availabilities
    ADD CONSTRAINT "PK_player_availabilities" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_availability_revisions
    ADD CONSTRAINT "PK_player_availability_revisions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_match_appearances
    ADD CONSTRAINT "PK_player_match_appearances" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_match_stats
    ADD CONSTRAINT "PK_player_match_stats" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_physical_workloads
    ADD CONSTRAINT "PK_player_physical_workloads" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.player_team_assignments
    ADD CONSTRAINT "PK_player_team_assignments" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.players
    ADD CONSTRAINT "PK_players" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.seasons
    ADD CONSTRAINT "PK_seasons" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.staff_access_profiles
    ADD CONSTRAINT "PK_staff_access_profiles" PRIMARY KEY ("UserId");



ALTER TABLE ONLY public.staff_team_scopes
    ADD CONSTRAINT "PK_staff_team_scopes" PRIMARY KEY ("UserId", "TeamId");



ALTER TABLE ONLY public.staff_user_claims
    ADD CONSTRAINT "PK_staff_user_claims" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.staff_user_logins
    ADD CONSTRAINT "PK_staff_user_logins" PRIMARY KEY ("LoginProvider", "ProviderKey");



ALTER TABLE ONLY public.staff_user_tokens
    ADD CONSTRAINT "PK_staff_user_tokens" PRIMARY KEY ("UserId", "LoginProvider", "Name");



ALTER TABLE ONLY public.staff_users
    ADD CONSTRAINT "PK_staff_users" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.stored_files
    ADD CONSTRAINT "PK_stored_files" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.teams
    ADD CONSTRAINT "PK_teams" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.training_session_participants
    ADD CONSTRAINT "PK_training_session_participants" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.training_sessions
    ADD CONSTRAINT "PK_training_sessions" PRIMARY KEY ("Id");



ALTER TABLE ONLY public.venues
    ADD CONSTRAINT "PK_venues" PRIMARY KEY ("Id");



CREATE UNIQUE INDEX "EmailIndex" ON public.staff_users USING btree ("NormalizedEmail");



CREATE INDEX "IX_audit_logs_action_occurred_at_utc" ON public.audit_logs USING btree (action, occurred_at_utc);



CREATE INDEX "IX_audit_logs_actor_user_id_occurred_at_utc" ON public.audit_logs USING btree (actor_user_id, occurred_at_utc);



CREATE INDEX "IX_audit_logs_entity_type_entity_id_occurred_at_utc" ON public.audit_logs USING btree (entity_type, entity_id, occurred_at_utc);



CREATE UNIQUE INDEX "IX_competitions_normalized_name" ON public.competitions USING btree (normalized_name);



CREATE UNIQUE INDEX "IX_external_media_references_media_item_id" ON public.external_media_references USING btree (media_item_id);



CREATE INDEX "IX_goalkeeper_match_stats_match_report_id" ON public.goalkeeper_match_stats USING btree (match_report_id);



CREATE UNIQUE INDEX "IX_goalkeeper_match_stats_player_match_appearance_id" ON public.goalkeeper_match_stats USING btree (player_match_appearance_id);



CREATE INDEX "IX_import_jobs_cancelled_by_user_id" ON public.import_jobs USING btree (cancelled_by_user_id);



CREATE INDEX "IX_import_jobs_confirmed_by_user_id" ON public.import_jobs USING btree (confirmed_by_user_id);



CREATE INDEX "IX_import_jobs_created_by_user_id_created_at_utc" ON public.import_jobs USING btree (created_by_user_id, created_at_utc);



CREATE INDEX "IX_import_jobs_import_type_source_system_created_at_utc" ON public.import_jobs USING btree (import_type, source_system, created_at_utc);



CREATE INDEX "IX_import_jobs_match_id_created_at_utc" ON public.import_jobs USING btree (match_id, created_at_utc);



CREATE INDEX "IX_import_jobs_processing_requested_by_user_id" ON public.import_jobs USING btree (processing_requested_by_user_id);



CREATE UNIQUE INDEX "IX_import_jobs_stored_file_id" ON public.import_jobs USING btree (stored_file_id);



CREATE INDEX "IX_import_jobs_team_id_status_created_at_utc" ON public.import_jobs USING btree (team_id, status, created_at_utc);



CREATE INDEX "IX_import_jobs_training_session_id" ON public.import_jobs USING btree (training_session_id);



CREATE UNIQUE INDEX "IX_import_preview_columns_import_job_id_ordinal" ON public.import_preview_columns USING btree (import_job_id, ordinal);



CREATE INDEX "IX_import_preview_rows_import_job_id_source_row_number" ON public.import_preview_rows USING btree (import_job_id, source_row_number);



CREATE INDEX "IX_import_validation_issues_import_job_id_severity_source_row_~" ON public.import_validation_issues USING btree (import_job_id, severity, source_row_number);



CREATE UNIQUE INDEX "IX_injury_record_revisions_injury_record_id_revision_number" ON public.injury_record_revisions USING btree (injury_record_id, revision_number);



CREATE INDEX "IX_injury_record_revisions_recorded_at_utc" ON public.injury_record_revisions USING btree (recorded_at_utc);



CREATE INDEX "IX_injury_record_revisions_recorded_by_user_id" ON public.injury_record_revisions USING btree (recorded_by_user_id);



CREATE INDEX "IX_injury_records_created_by_user_id" ON public.injury_records USING btree (created_by_user_id);



CREATE INDEX "IX_injury_records_player_id_occurred_on" ON public.injury_records USING btree (player_id, occurred_on);



CREATE INDEX "IX_injury_records_resolved_by_user_id" ON public.injury_records USING btree (resolved_by_user_id);



CREATE INDEX "IX_injury_records_team_id_status_occurred_on" ON public.injury_records USING btree (team_id, status, occurred_on);



CREATE UNIQUE INDEX "IX_match_lineup_entries_match_id_player_id" ON public.match_lineup_entries USING btree (match_id, player_id);



CREATE INDEX "IX_match_lineup_entries_player_id" ON public.match_lineup_entries USING btree (player_id);



CREATE INDEX "IX_match_lineups_captain_player_id" ON public.match_lineups USING btree (captain_player_id);



CREATE UNIQUE INDEX "IX_match_lineups_match_id" ON public.match_lineups USING btree (match_id);



CREATE UNIQUE INDEX "IX_match_reports_match_id" ON public.match_reports USING btree (match_id);



CREATE INDEX "IX_match_reports_status" ON public.match_reports USING btree (status);



CREATE INDEX "IX_match_reports_status_updated_at_utc" ON public.match_reports USING btree (status, updated_at_utc);



CREATE UNIQUE INDEX "IX_match_substitutions_match_id_sequence" ON public.match_substitutions USING btree (match_id, sequence);



CREATE INDEX "IX_match_substitutions_player_in_id" ON public.match_substitutions USING btree (player_in_id);



CREATE INDEX "IX_match_substitutions_player_out_id" ON public.match_substitutions USING btree (player_out_id);



CREATE INDEX "IX_matches_competition_id" ON public.matches USING btree (competition_id);



CREATE INDEX "IX_matches_opponent_id" ON public.matches USING btree (opponent_id);



CREATE INDEX "IX_matches_season_id_kickoff_at_utc" ON public.matches USING btree (season_id, kickoff_at_utc);



CREATE INDEX "IX_matches_status_is_archived" ON public.matches USING btree (status, is_archived);



CREATE INDEX "IX_matches_team_id_kickoff_at_utc" ON public.matches USING btree (team_id, kickoff_at_utc);



CREATE INDEX "IX_matches_venue_id" ON public.matches USING btree (venue_id);



CREATE UNIQUE INDEX "IX_media_assets_media_item_id" ON public.media_assets USING btree (media_item_id);



CREATE UNIQUE INDEX "IX_media_assets_stored_file_id" ON public.media_assets USING btree (stored_file_id);



CREATE INDEX "IX_media_items_archived_by_user_id" ON public.media_items USING btree (archived_by_user_id);



CREATE INDEX "IX_media_items_created_by_user_id" ON public.media_items USING btree (created_by_user_id);



CREATE INDEX "IX_media_items_team_id_is_archived_created_at_utc" ON public.media_items USING btree (team_id, is_archived, created_at_utc);



CREATE INDEX "IX_media_match_links_linked_by_user_id" ON public.media_match_links USING btree (linked_by_user_id);



CREATE INDEX "IX_media_match_links_match_id_unlinked_at_utc" ON public.media_match_links USING btree (match_id, unlinked_at_utc);



CREATE UNIQUE INDEX "IX_media_match_links_media_item_id_match_id_unlinked_at_utc" ON public.media_match_links USING btree (media_item_id, match_id, unlinked_at_utc) WHERE (unlinked_at_utc IS NULL);



CREATE INDEX "IX_media_match_links_unlinked_by_user_id" ON public.media_match_links USING btree (unlinked_by_user_id);



CREATE INDEX "IX_media_match_report_links_linked_by_user_id" ON public.media_match_report_links USING btree (linked_by_user_id);



CREATE INDEX "IX_media_match_report_links_match_report_id_unlinked_at_utc" ON public.media_match_report_links USING btree (match_report_id, unlinked_at_utc);



CREATE UNIQUE INDEX "IX_media_match_report_links_media_item_id_match_report_id_unli~" ON public.media_match_report_links USING btree (media_item_id, match_report_id, unlinked_at_utc) WHERE (unlinked_at_utc IS NULL);



CREATE INDEX "IX_media_match_report_links_unlinked_by_user_id" ON public.media_match_report_links USING btree (unlinked_by_user_id);



CREATE INDEX "IX_media_player_links_linked_by_user_id" ON public.media_player_links USING btree (linked_by_user_id);



CREATE UNIQUE INDEX "IX_media_player_links_media_item_id_player_id_unlinked_at_utc" ON public.media_player_links USING btree (media_item_id, player_id, unlinked_at_utc) WHERE (unlinked_at_utc IS NULL);



CREATE INDEX "IX_media_player_links_player_id_unlinked_at_utc" ON public.media_player_links USING btree (player_id, unlinked_at_utc);



CREATE INDEX "IX_media_player_links_unlinked_by_user_id" ON public.media_player_links USING btree (unlinked_by_user_id);



CREATE UNIQUE INDEX "IX_opponents_normalized_name" ON public.opponents USING btree (normalized_name);



CREATE INDEX "IX_physical_metric_values_metric_code" ON public.physical_metric_values USING btree (metric_code);



CREATE UNIQUE INDEX "IX_physical_metric_values_physical_workload_revision_id_metric~" ON public.physical_metric_values USING btree (physical_workload_revision_id, metric_code);



CREATE INDEX "IX_physical_workload_revisions_import_job_id" ON public.physical_workload_revisions USING btree (import_job_id);



CREATE UNIQUE INDEX "IX_physical_workload_revisions_player_physical_workload_id_rev~" ON public.physical_workload_revisions USING btree (player_physical_workload_id, revision_number);



CREATE INDEX "IX_physical_workload_revisions_recorded_by_user_id" ON public.physical_workload_revisions USING btree (recorded_by_user_id);



CREATE UNIQUE INDEX "IX_player_availabilities_player_id_team_id" ON public.player_availabilities USING btree (player_id, team_id);



CREATE INDEX "IX_player_availabilities_team_id" ON public.player_availabilities USING btree (team_id);



CREATE UNIQUE INDEX "IX_player_availability_revisions_player_availability_id_revisi~" ON public.player_availability_revisions USING btree (player_availability_id, revision_number);



CREATE INDEX "IX_player_availability_revisions_recorded_at_utc" ON public.player_availability_revisions USING btree (recorded_at_utc);



CREATE INDEX "IX_player_availability_revisions_recorded_by_user_id" ON public.player_availability_revisions USING btree (recorded_by_user_id);



CREATE UNIQUE INDEX "IX_player_match_appearances_match_id_player_id" ON public.player_match_appearances USING btree (match_id, player_id);



CREATE INDEX "IX_player_match_appearances_player_id" ON public.player_match_appearances USING btree (player_id);



CREATE INDEX "IX_player_match_stats_match_report_id" ON public.player_match_stats USING btree (match_report_id);



CREATE UNIQUE INDEX "IX_player_match_stats_player_match_appearance_id" ON public.player_match_stats USING btree (player_match_appearance_id);



CREATE INDEX "IX_player_physical_workloads_player_id_occurred_on" ON public.player_physical_workloads USING btree (player_id, occurred_on);



CREATE UNIQUE INDEX "IX_player_physical_workloads_player_match_appearance_id" ON public.player_physical_workloads USING btree (player_match_appearance_id);



CREATE INDEX "IX_player_physical_workloads_team_id_occurred_on" ON public.player_physical_workloads USING btree (team_id, occurred_on);



CREATE UNIQUE INDEX "IX_player_physical_workloads_training_session_participant_id" ON public.player_physical_workloads USING btree (training_session_participant_id);



CREATE INDEX "IX_player_team_assignments_player_id_start_date_end_date_Id" ON public.player_team_assignments USING btree (player_id, start_date, end_date, "Id");



CREATE UNIQUE INDEX "IX_player_team_assignments_player_id_team_id" ON public.player_team_assignments USING btree (player_id, team_id) WHERE (end_date IS NULL);



CREATE INDEX "IX_player_team_assignments_player_id_team_id_start_date_end_da~" ON public.player_team_assignments USING btree (player_id, team_id, start_date, end_date);



CREATE INDEX "IX_player_team_assignments_team_id_start_date_end_date_player_~" ON public.player_team_assignments USING btree (team_id, start_date, end_date, player_id);



CREATE INDEX "IX_players_status_last_name_first_name_Id" ON public.players USING btree (status, last_name, first_name, "Id");



CREATE UNIQUE INDEX "IX_seasons_normalized_name" ON public.seasons USING btree (normalized_name);



CREATE INDEX "IX_staff_team_scopes_TeamId" ON public.staff_team_scopes USING btree ("TeamId");



CREATE INDEX "IX_staff_user_claims_UserId" ON public.staff_user_claims USING btree ("UserId");



CREATE INDEX "IX_staff_user_logins_UserId" ON public.staff_user_logins USING btree ("UserId");



CREATE INDEX "IX_stored_files_archived_by_user_id" ON public.stored_files USING btree (archived_by_user_id);



CREATE INDEX "IX_stored_files_is_archived_archived_at_utc" ON public.stored_files USING btree (is_archived, archived_at_utc);



CREATE UNIQUE INDEX "IX_stored_files_storage_key" ON public.stored_files USING btree (storage_key);



CREATE INDEX "IX_stored_files_uploaded_by_user_id_created_at_utc" ON public.stored_files USING btree (uploaded_by_user_id, created_at_utc);



CREATE UNIQUE INDEX "IX_teams_normalized_name" ON public.teams USING btree (normalized_name);



CREATE INDEX "IX_teams_status_display_order" ON public.teams USING btree (status, display_order);



CREATE INDEX "IX_training_session_participants_added_by_user_id" ON public.training_session_participants USING btree (added_by_user_id);



CREATE INDEX "IX_training_session_participants_player_id_added_at_utc" ON public.training_session_participants USING btree (player_id, added_at_utc);



CREATE INDEX "IX_training_session_participants_removed_by_user_id" ON public.training_session_participants USING btree (removed_by_user_id);



CREATE UNIQUE INDEX "IX_training_session_participants_training_session_id_player_id" ON public.training_session_participants USING btree (training_session_id, player_id) WHERE (removed_at_utc IS NULL);



CREATE INDEX "IX_training_session_participants_training_session_id_removed_a~" ON public.training_session_participants USING btree (training_session_id, removed_at_utc);



CREATE INDEX "IX_training_sessions_cancelled_by_user_id" ON public.training_sessions USING btree (cancelled_by_user_id);



CREATE INDEX "IX_training_sessions_completed_by_user_id" ON public.training_sessions USING btree (completed_by_user_id);



CREATE INDEX "IX_training_sessions_created_by_user_id" ON public.training_sessions USING btree (created_by_user_id);



CREATE INDEX "IX_training_sessions_status_session_date" ON public.training_sessions USING btree (status, session_date);



CREATE INDEX "IX_training_sessions_team_id_session_date_status" ON public.training_sessions USING btree (team_id, session_date, status);



CREATE UNIQUE INDEX "IX_venues_normalized_name" ON public.venues USING btree (normalized_name);



CREATE UNIQUE INDEX "UserNameIndex" ON public.staff_users USING btree ("NormalizedUserName");



ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "FK_audit_logs_staff_users_actor_user_id" FOREIGN KEY (actor_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.external_media_references
    ADD CONSTRAINT "FK_external_media_references_media_items_media_item_id" FOREIGN KEY (media_item_id) REFERENCES public.media_items("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.goalkeeper_match_stats
    ADD CONSTRAINT "FK_goalkeeper_match_stats_match_reports_match_report_id" FOREIGN KEY (match_report_id) REFERENCES public.match_reports("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.goalkeeper_match_stats
    ADD CONSTRAINT "FK_goalkeeper_match_stats_player_match_appearances_player_matc~" FOREIGN KEY (player_match_appearance_id) REFERENCES public.player_match_appearances("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_staff_users_cancelled_by_user_id" FOREIGN KEY (cancelled_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_staff_users_confirmed_by_user_id" FOREIGN KEY (confirmed_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_staff_users_created_by_user_id" FOREIGN KEY (created_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_staff_users_processing_requested_by_user_id" FOREIGN KEY (processing_requested_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_stored_files_stored_file_id" FOREIGN KEY (stored_file_id) REFERENCES public.stored_files("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_jobs
    ADD CONSTRAINT "FK_import_jobs_training_sessions_training_session_id" FOREIGN KEY (training_session_id) REFERENCES public.training_sessions("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.import_preview_columns
    ADD CONSTRAINT "FK_import_preview_columns_import_jobs_import_job_id" FOREIGN KEY (import_job_id) REFERENCES public.import_jobs("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.import_preview_rows
    ADD CONSTRAINT "FK_import_preview_rows_import_jobs_import_job_id" FOREIGN KEY (import_job_id) REFERENCES public.import_jobs("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.import_validation_issues
    ADD CONSTRAINT "FK_import_validation_issues_import_jobs_import_job_id" FOREIGN KEY (import_job_id) REFERENCES public.import_jobs("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.injury_record_revisions
    ADD CONSTRAINT "FK_injury_record_revisions_injury_records_injury_record_id" FOREIGN KEY (injury_record_id) REFERENCES public.injury_records("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.injury_record_revisions
    ADD CONSTRAINT "FK_injury_record_revisions_staff_users_recorded_by_user_id" FOREIGN KEY (recorded_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.injury_records
    ADD CONSTRAINT "FK_injury_records_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.injury_records
    ADD CONSTRAINT "FK_injury_records_staff_users_created_by_user_id" FOREIGN KEY (created_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.injury_records
    ADD CONSTRAINT "FK_injury_records_staff_users_resolved_by_user_id" FOREIGN KEY (resolved_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.injury_records
    ADD CONSTRAINT "FK_injury_records_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_lineup_entries
    ADD CONSTRAINT "FK_match_lineup_entries_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_lineup_entries
    ADD CONSTRAINT "FK_match_lineup_entries_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_lineups
    ADD CONSTRAINT "FK_match_lineups_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_lineups
    ADD CONSTRAINT "FK_match_lineups_players_captain_player_id" FOREIGN KEY (captain_player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_reports
    ADD CONSTRAINT "FK_match_reports_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_substitutions
    ADD CONSTRAINT "FK_match_substitutions_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_substitutions
    ADD CONSTRAINT "FK_match_substitutions_players_player_in_id" FOREIGN KEY (player_in_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.match_substitutions
    ADD CONSTRAINT "FK_match_substitutions_players_player_out_id" FOREIGN KEY (player_out_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "FK_matches_competitions_competition_id" FOREIGN KEY (competition_id) REFERENCES public.competitions("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "FK_matches_opponents_opponent_id" FOREIGN KEY (opponent_id) REFERENCES public.opponents("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "FK_matches_seasons_season_id" FOREIGN KEY (season_id) REFERENCES public.seasons("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "FK_matches_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.matches
    ADD CONSTRAINT "FK_matches_venues_venue_id" FOREIGN KEY (venue_id) REFERENCES public.venues("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_assets
    ADD CONSTRAINT "FK_media_assets_media_items_media_item_id" FOREIGN KEY (media_item_id) REFERENCES public.media_items("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_assets
    ADD CONSTRAINT "FK_media_assets_stored_files_stored_file_id" FOREIGN KEY (stored_file_id) REFERENCES public.stored_files("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_items
    ADD CONSTRAINT "FK_media_items_staff_users_archived_by_user_id" FOREIGN KEY (archived_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_items
    ADD CONSTRAINT "FK_media_items_staff_users_created_by_user_id" FOREIGN KEY (created_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_items
    ADD CONSTRAINT "FK_media_items_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_links
    ADD CONSTRAINT "FK_media_match_links_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_links
    ADD CONSTRAINT "FK_media_match_links_media_items_media_item_id" FOREIGN KEY (media_item_id) REFERENCES public.media_items("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_links
    ADD CONSTRAINT "FK_media_match_links_staff_users_linked_by_user_id" FOREIGN KEY (linked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_links
    ADD CONSTRAINT "FK_media_match_links_staff_users_unlinked_by_user_id" FOREIGN KEY (unlinked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_report_links
    ADD CONSTRAINT "FK_media_match_report_links_match_reports_match_report_id" FOREIGN KEY (match_report_id) REFERENCES public.match_reports("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_report_links
    ADD CONSTRAINT "FK_media_match_report_links_media_items_media_item_id" FOREIGN KEY (media_item_id) REFERENCES public.media_items("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_report_links
    ADD CONSTRAINT "FK_media_match_report_links_staff_users_linked_by_user_id" FOREIGN KEY (linked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_match_report_links
    ADD CONSTRAINT "FK_media_match_report_links_staff_users_unlinked_by_user_id" FOREIGN KEY (unlinked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_player_links
    ADD CONSTRAINT "FK_media_player_links_media_items_media_item_id" FOREIGN KEY (media_item_id) REFERENCES public.media_items("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_player_links
    ADD CONSTRAINT "FK_media_player_links_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_player_links
    ADD CONSTRAINT "FK_media_player_links_staff_users_linked_by_user_id" FOREIGN KEY (linked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.media_player_links
    ADD CONSTRAINT "FK_media_player_links_staff_users_unlinked_by_user_id" FOREIGN KEY (unlinked_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.physical_metric_values
    ADD CONSTRAINT "FK_physical_metric_values_physical_workload_revisions_physical~" FOREIGN KEY (physical_workload_revision_id) REFERENCES public.physical_workload_revisions("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.physical_workload_revisions
    ADD CONSTRAINT "FK_physical_workload_revisions_import_jobs_import_job_id" FOREIGN KEY (import_job_id) REFERENCES public.import_jobs("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.physical_workload_revisions
    ADD CONSTRAINT "FK_physical_workload_revisions_player_physical_workloads_playe~" FOREIGN KEY (player_physical_workload_id) REFERENCES public.player_physical_workloads("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.physical_workload_revisions
    ADD CONSTRAINT "FK_physical_workload_revisions_staff_users_recorded_by_user_id" FOREIGN KEY (recorded_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_availabilities
    ADD CONSTRAINT "FK_player_availabilities_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_availabilities
    ADD CONSTRAINT "FK_player_availabilities_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_availability_revisions
    ADD CONSTRAINT "FK_player_availability_revisions_player_availabilities_player_~" FOREIGN KEY (player_availability_id) REFERENCES public.player_availabilities("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_availability_revisions
    ADD CONSTRAINT "FK_player_availability_revisions_staff_users_recorded_by_user_~" FOREIGN KEY (recorded_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_match_appearances
    ADD CONSTRAINT "FK_player_match_appearances_matches_match_id" FOREIGN KEY (match_id) REFERENCES public.matches("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_match_appearances
    ADD CONSTRAINT "FK_player_match_appearances_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_match_stats
    ADD CONSTRAINT "FK_player_match_stats_match_reports_match_report_id" FOREIGN KEY (match_report_id) REFERENCES public.match_reports("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_match_stats
    ADD CONSTRAINT "FK_player_match_stats_player_match_appearances_player_match_ap~" FOREIGN KEY (player_match_appearance_id) REFERENCES public.player_match_appearances("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_physical_workloads
    ADD CONSTRAINT "FK_player_physical_workloads_player_match_appearances_player_m~" FOREIGN KEY (player_match_appearance_id) REFERENCES public.player_match_appearances("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_physical_workloads
    ADD CONSTRAINT "FK_player_physical_workloads_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_physical_workloads
    ADD CONSTRAINT "FK_player_physical_workloads_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_physical_workloads
    ADD CONSTRAINT "FK_player_physical_workloads_training_session_participants_tra~" FOREIGN KEY (training_session_participant_id) REFERENCES public.training_session_participants("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_team_assignments
    ADD CONSTRAINT "FK_player_team_assignments_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.player_team_assignments
    ADD CONSTRAINT "FK_player_team_assignments_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.staff_access_profiles
    ADD CONSTRAINT "FK_staff_access_profiles_staff_users_UserId" FOREIGN KEY ("UserId") REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.staff_team_scopes
    ADD CONSTRAINT "FK_staff_team_scopes_staff_access_profiles_UserId" FOREIGN KEY ("UserId") REFERENCES public.staff_access_profiles("UserId") ON DELETE RESTRICT;



ALTER TABLE ONLY public.staff_team_scopes
    ADD CONSTRAINT "FK_staff_team_scopes_teams_TeamId" FOREIGN KEY ("TeamId") REFERENCES public.teams("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.staff_user_claims
    ADD CONSTRAINT "FK_staff_user_claims_staff_users_UserId" FOREIGN KEY ("UserId") REFERENCES public.staff_users("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.staff_user_logins
    ADD CONSTRAINT "FK_staff_user_logins_staff_users_UserId" FOREIGN KEY ("UserId") REFERENCES public.staff_users("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.staff_user_tokens
    ADD CONSTRAINT "FK_staff_user_tokens_staff_users_UserId" FOREIGN KEY ("UserId") REFERENCES public.staff_users("Id") ON DELETE CASCADE;



ALTER TABLE ONLY public.stored_files
    ADD CONSTRAINT "FK_stored_files_staff_users_archived_by_user_id" FOREIGN KEY (archived_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.stored_files
    ADD CONSTRAINT "FK_stored_files_staff_users_uploaded_by_user_id" FOREIGN KEY (uploaded_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_session_participants
    ADD CONSTRAINT "FK_training_session_participants_players_player_id" FOREIGN KEY (player_id) REFERENCES public.players("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_session_participants
    ADD CONSTRAINT "FK_training_session_participants_staff_users_added_by_user_id" FOREIGN KEY (added_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_session_participants
    ADD CONSTRAINT "FK_training_session_participants_staff_users_removed_by_user_id" FOREIGN KEY (removed_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_session_participants
    ADD CONSTRAINT "FK_training_session_participants_training_sessions_training_se~" FOREIGN KEY (training_session_id) REFERENCES public.training_sessions("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_sessions
    ADD CONSTRAINT "FK_training_sessions_staff_users_cancelled_by_user_id" FOREIGN KEY (cancelled_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_sessions
    ADD CONSTRAINT "FK_training_sessions_staff_users_completed_by_user_id" FOREIGN KEY (completed_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_sessions
    ADD CONSTRAINT "FK_training_sessions_staff_users_created_by_user_id" FOREIGN KEY (created_by_user_id) REFERENCES public.staff_users("Id") ON DELETE RESTRICT;



ALTER TABLE ONLY public.training_sessions
    ADD CONSTRAINT "FK_training_sessions_teams_team_id" FOREIGN KEY (team_id) REFERENCES public.teams("Id") ON DELETE RESTRICT;



