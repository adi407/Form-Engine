--
-- PostgreSQL database dump
--

\restrict qsc67X4dfZdrqM7u52GeAc1eXoBpEDrKJaPEkzfDgu2V29g2jchSncVBehizLyn

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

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

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: field_options_cache; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.field_options_cache (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    form_id uuid NOT NULL,
    field_id character varying(255) NOT NULL,
    depends_on_value character varying(500),
    options jsonb NOT NULL,
    cached_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: flyway_schema_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.flyway_schema_history (
    installed_rank integer NOT NULL,
    version character varying(50),
    description character varying(200) NOT NULL,
    type character varying(20) NOT NULL,
    script character varying(1000) NOT NULL,
    checksum integer,
    installed_by character varying(100) NOT NULL,
    installed_on timestamp without time zone DEFAULT now() NOT NULL,
    execution_time integer NOT NULL,
    success boolean NOT NULL
);


--
-- Name: form_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.form_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    form_id uuid NOT NULL,
    submitted_by uuid,
    data jsonb NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    submitted_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT form_submissions_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[])))
);


--
-- Name: forms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.forms (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    slug character varying(255) NOT NULL,
    schema jsonb NOT NULL,
    status character varying(20) DEFAULT 'DRAFT'::character varying NOT NULL,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT forms_status_check CHECK (((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'PUBLISHED'::character varying, 'ARCHIVED'::character varying])::text[])))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) DEFAULT 'USER'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'USER'::character varying])::text[])))
);


--
-- Data for Name: field_options_cache; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.field_options_cache (id, form_id, field_id, depends_on_value, options, cached_at) FROM stdin;
\.


--
-- Data for Name: flyway_schema_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, installed_on, execution_time, success) FROM stdin;
1	1	init tables	SQL	V1__init_tables.sql	-426353677	form_engine_user	2026-05-15 12:37:40.907078	100	t
2	2	seed admin	SQL	V2__seed_admin.sql	559411445	form_engine_user	2026-05-15 12:37:41.048575	6	t
\.


--
-- Data for Name: form_submissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_submissions (id, form_id, submitted_by, data, status, submitted_at) FROM stdin;
\.


--
-- Data for Name: forms; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.forms (id, name, description, slug, schema, status, created_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, password_hash, role, created_at) FROM stdin;
3efd8db8-b4a9-41c0-9a24-402c4e8ef787	admin@formengine.local	$2b$12$mq.zgiZvhOgoFlsnbAIlb.mG6OBgOdoZlNDhY9v9NJxn.fxyMb2uq	ADMIN	2026-05-15 12:37:41.059525
\.


--
-- Name: field_options_cache field_options_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.field_options_cache
    ADD CONSTRAINT field_options_cache_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history flyway_schema_history_pk; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flyway_schema_history
    ADD CONSTRAINT flyway_schema_history_pk PRIMARY KEY (installed_rank);


--
-- Name: form_submissions form_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_submissions
    ADD CONSTRAINT form_submissions_pkey PRIMARY KEY (id);


--
-- Name: forms forms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.forms
    ADD CONSTRAINT forms_pkey PRIMARY KEY (id);


--
-- Name: forms forms_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.forms
    ADD CONSTRAINT forms_slug_key UNIQUE (slug);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history_s_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX flyway_schema_history_s_idx ON public.flyway_schema_history USING btree (success);


--
-- Name: idx_field_options_cache_no_dep; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_field_options_cache_no_dep ON public.field_options_cache USING btree (form_id, field_id) WHERE (depends_on_value IS NULL);


--
-- Name: idx_field_options_cache_options; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_field_options_cache_options ON public.field_options_cache USING gin (options);


--
-- Name: idx_field_options_cache_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_field_options_cache_unique ON public.field_options_cache USING btree (form_id, field_id, depends_on_value) WHERE (depends_on_value IS NOT NULL);


--
-- Name: idx_forms_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_forms_created_by ON public.forms USING btree (created_by);


--
-- Name: idx_forms_schema; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_forms_schema ON public.forms USING gin (schema);


--
-- Name: idx_forms_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_forms_slug ON public.forms USING btree (slug);


--
-- Name: idx_forms_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_forms_status ON public.forms USING btree (status);


--
-- Name: idx_submissions_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_submissions_data ON public.form_submissions USING gin (data);


--
-- Name: idx_submissions_form_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_submissions_form_id ON public.form_submissions USING btree (form_id);


--
-- Name: idx_submissions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_submissions_status ON public.form_submissions USING btree (status);


--
-- Name: idx_submissions_submitted_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_submissions_submitted_by ON public.form_submissions USING btree (submitted_by);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: forms trg_forms_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_forms_updated_at BEFORE UPDATE ON public.forms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: field_options_cache field_options_cache_form_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.field_options_cache
    ADD CONSTRAINT field_options_cache_form_id_fkey FOREIGN KEY (form_id) REFERENCES public.forms(id) ON DELETE CASCADE;


--
-- Name: form_submissions form_submissions_form_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_submissions
    ADD CONSTRAINT form_submissions_form_id_fkey FOREIGN KEY (form_id) REFERENCES public.forms(id) ON DELETE CASCADE;


--
-- Name: form_submissions form_submissions_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.form_submissions
    ADD CONSTRAINT form_submissions_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: forms forms_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.forms
    ADD CONSTRAINT forms_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict qsc67X4dfZdrqM7u52GeAc1eXoBpEDrKJaPEkzfDgu2V29g2jchSncVBehizLyn

