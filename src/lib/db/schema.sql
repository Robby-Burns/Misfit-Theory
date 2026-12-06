create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  parent_pin_hash text,
  retention_days integer not null default 30 check (retention_days > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists child_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  display_name text not null,
  grade_level text not null check (grade_level ~ '^(K|[1-9]|1[0-2])$'),
  default_preset text not null default 'explorer',
  pin_hash text,
  points_total integer not null default 0 check (points_total >= 0),
  coins_balance integer not null default 0 check (coins_balance >= 0),
  preferences jsonb not null default '{}'::jsonb,
  family_coop_opt_in boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint child_profiles_family_id_id_key unique (family_id, id)
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid,
  actor_role text not null check (actor_role in ('Parent_Admin', 'Child_Learner')),
  token_hash text not null unique,
  parent_elevated boolean not null default false,
  rotated_from uuid references sessions(id) on delete set null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint sessions_family_id_child_id_fkey
    foreign key (family_id, child_id)
    references child_profiles (family_id, id)
    on delete cascade
);

create table if not exists concepts (
  id uuid primary key default gen_random_uuid(),
  canonical_key text not null unique,
  canonical_name text not null,
  subject text not null,
  grade_level text not null check (grade_level ~ '^(K|[1-9]|1[0-2])$'),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists concept_aliases (
  id uuid primary key default gen_random_uuid(),
  concept_id uuid not null references concepts(id) on delete cascade,
  alias text not null,
  created_at timestamptz not null default now(),
  unique (concept_id, alias)
);

create table if not exists concept_prerequisites (
  concept_id uuid not null references concepts(id) on delete cascade,
  prerequisite_concept_id uuid not null references concepts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (concept_id, prerequisite_concept_id),
  check (concept_id <> prerequisite_concept_id)
);

create table if not exists homework_sessions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  title text,
  status text not null default 'open',
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists homework_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  homework_session_id uuid references homework_sessions(id) on delete cascade,
  concept_id uuid references concepts(id) on delete set null,
  problem_number text,
  raw_text text,
  confidence text check (confidence in ('high', 'medium', 'low')),
  confirmed_by_user boolean not null default false,
  has_semantic_conflict boolean not null default false,
  raw_image_ref text,
  raw_ocr_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  title text not null,
  theme_prompt text,
  status text not null default 'planned',
  starts_on date,
  ends_on date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, child_id, title)
);

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid references concepts(id) on delete set null,
  campaign_id uuid references campaigns(id) on delete set null,
  title text not null,
  status text not null default 'assigned',
  assigned_at timestamptz not null default now(),
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists activity_performances (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  assignment_id uuid references assignments(id) on delete set null,
  concept_id uuid references concepts(id) on delete set null,
  activity_type text not null,
  is_correct boolean,
  hints_used integer not null default 0 check (hints_used >= 0),
  duration_ms integer check (duration_ms >= 0),
  created_at timestamptz not null default now()
);

create table if not exists concept_mastery (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid not null references concepts(id) on delete cascade,
  status text not null default 'unseen' check (
    status in ('unseen', 'developing', 'proficient', 'mastered', 'maintenance', 'needs_review')
  ),
  independent_accuracy numeric(5, 4),
  hint_reliance numeric(5, 4),
  confidence numeric(5, 4),
  next_review_at timestamptz,
  last_evidence_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, child_id, concept_id)
);

create table if not exists mastery_evidence (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid not null references concepts(id) on delete cascade,
  concept_mastery_id uuid references concept_mastery(id) on delete set null,
  evidence_type text not null default 'attempt',
  is_correct boolean,
  source_type text,
  source_id uuid,
  transfer_check_passed boolean,
  delayed_retrieval_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists misconception_logs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid not null references concepts(id) on delete cascade,
  misconception_code text not null,
  description text,
  occurrence_count integer not null default 1 check (occurrence_count > 0),
  active boolean not null default true,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, child_id, concept_id, misconception_code)
);

create table if not exists ocr_extractions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  homework_item_id uuid references homework_items(id) on delete cascade,
  raw_image_ref text,
  raw_ocr_json jsonb not null default '{}'::jsonb,
  per_element_confidence jsonb not null default '{}'::jsonb,
  ocr_status text not null default 'OCR_PENDING' check (
    ocr_status in (
      'OCR_PENDING',
      'OCR_NEEDS_CONFIRMATION',
      'OCR_READY',
      'OCR_FAILED',
      'OCR_MANUAL_FALLBACK'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists tutor_sessions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid references concepts(id) on delete set null,
  homework_item_id uuid references homework_items(id) on delete set null,
  campaign_id uuid references campaigns(id) on delete set null,
  state text not null default 'INDEPENDENT_ATTEMPT' check (
    state in (
      'INDEPENDENT_ATTEMPT',
      'HINT_1_DIRECTION',
      'HINT_2_NARROW',
      'HINT_3_TARGETED',
      'PARALLEL_WORKED_EXAMPLE',
      'RETURN_TO_ORIGINAL',
      'TRANSFER_CHECK',
      'SESSION_COMPLETE'
    )
  ),
  current_problem jsonb not null default '{}'::jsonb,
  hints_used integer not null default 0 check (hints_used >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists economy_ledger (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  idempotency_key text not null,
  currency text not null default 'coins' check (currency in ('coins', 'points')),
  amount integer not null check (amount <> 0),
  balance_after integer not null check (balance_after >= 0),
  reason text,
  created_at timestamptz not null default now(),
  unique (family_id, child_id, idempotency_key)
);

create table if not exists trophy_artifacts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  artifact_key text not null,
  title text not null,
  earned_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique (family_id, child_id, artifact_key)
);

create table if not exists spaced_repetition_schedule (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  child_id uuid not null references child_profiles(id) on delete cascade,
  concept_id uuid not null references concepts(id) on delete cascade,
  next_review_at timestamptz not null default now(),
  interval_days integer not null default 1 check (interval_days > 0),
  review_count integer not null default 0 check (review_count >= 0),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, child_id, concept_id)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete set null,
  child_id uuid references child_profiles(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists telemetry_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references families(id) on delete set null,
  child_id uuid references child_profiles(id) on delete set null,
  event_name text not null,
  request_id text,
  event_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists family_coop_expeditions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  title text not null,
  status text not null default 'planned',
  progress jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, title)
);

create index if not exists child_profiles_family_id_idx
  on child_profiles (family_id);

create index if not exists sessions_family_child_idx
  on sessions (family_id, child_id);

create unique index if not exists concept_aliases_alias_lower_unique
  on concept_aliases (lower(alias));

create index if not exists homework_sessions_family_child_idx
  on homework_sessions (family_id, child_id);

create index if not exists homework_items_family_child_concept_idx
  on homework_items (family_id, child_id, concept_id);

create index if not exists campaigns_family_child_idx
  on campaigns (family_id, child_id);

create index if not exists assignments_family_child_concept_idx
  on assignments (family_id, child_id, concept_id);

create index if not exists activity_performances_family_child_concept_idx
  on activity_performances (family_id, child_id, concept_id);

create index if not exists concept_mastery_family_child_concept_idx
  on concept_mastery (family_id, child_id, concept_id);

create index if not exists mastery_evidence_family_child_concept_idx
  on mastery_evidence (family_id, child_id, concept_id);

create index if not exists misconception_logs_family_child_concept_idx
  on misconception_logs (family_id, child_id, concept_id);

create index if not exists ocr_extractions_family_child_idx
  on ocr_extractions (family_id, child_id);

create index if not exists tutor_sessions_family_child_idx
  on tutor_sessions (family_id, child_id);

create index if not exists economy_ledger_family_child_created_idx
  on economy_ledger (family_id, child_id, created_at);

create index if not exists trophy_artifacts_family_child_idx
  on trophy_artifacts (family_id, child_id);

create index if not exists spaced_repetition_schedule_family_child_idx
  on spaced_repetition_schedule (family_id, child_id);

create index if not exists spaced_repetition_schedule_next_review_at_idx
  on spaced_repetition_schedule (next_review_at);

create index if not exists audit_logs_family_child_created_idx
  on audit_logs (family_id, child_id, created_at);

create index if not exists telemetry_events_name_created_idx
  on telemetry_events (event_name, created_at);

create index if not exists family_coop_expeditions_family_id_idx
  on family_coop_expeditions (family_id);

insert into concepts (id, canonical_key, canonical_name, subject, grade_level) values
  ('10000000-0000-4000-8000-000000000001', 'counting-to-20', 'Counting to 20', 'math', 'K'),
  ('10000000-0000-4000-8000-000000000002', 'addition-within-20', 'Addition Within 20', 'math', '1'),
  ('10000000-0000-4000-8000-000000000003', 'place-value-to-100', 'Place Value to 100', 'math', '2'),
  ('10000000-0000-4000-8000-000000000004', 'multiplication-facts', 'Multiplication Facts', 'math', '3'),
  ('10000000-0000-4000-8000-000000000005', 'fraction-addition', 'Fraction Addition', 'math', '4'),
  ('10000000-0000-4000-8000-000000000006', 'decimal-place-value', 'Decimal Place Value', 'math', '5'),
  ('10000000-0000-4000-8000-000000000007', 'ratios-and-rates', 'Ratios and Rates', 'math', '6'),
  ('10000000-0000-4000-8000-000000000008', 'integer-operations', 'Integer Operations', 'math', '7'),
  ('10000000-0000-4000-8000-000000000009', 'linear-equations', 'Linear Equations', 'math', '8'),
  ('10000000-0000-4000-8000-000000000010', 'systems-of-equations', 'Systems of Equations', 'math', '9'),
  ('10000000-0000-4000-8000-000000000011', 'quadratic-functions', 'Quadratic Functions', 'math', '10'),
  ('10000000-0000-4000-8000-000000000012', 'trigonometric-ratios', 'Trigonometric Ratios', 'math', '11'),
  ('10000000-0000-4000-8000-000000000013', 'derivatives', 'Derivatives', 'math', '12')
on conflict (canonical_key) do nothing;

insert into concept_aliases (id, concept_id, alias) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Counting to 20'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Addition Within 20'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'Place Value to 100'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'Multiplication Facts'),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'Fraction Addition'),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'Decimal Place Value'),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 'Ratios and Rates'),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000008', 'Integer Operations'),
  ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000009', 'Linear Equations'),
  ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000010', 'Systems of Equations'),
  ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000011', 'Quadratic Functions'),
  ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000012', 'Trigonometric Ratios'),
  ('20000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000013', 'Derivatives')
on conflict do nothing;

insert into concept_prerequisites (concept_id, prerequisite_concept_id) values
  ('10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002'),
  ('10000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003'),
  ('10000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000004'),
  ('10000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005'),
  ('10000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000006'),
  ('10000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000007'),
  ('10000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000008'),
  ('10000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000009'),
  ('10000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000010'),
  ('10000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000011'),
  ('10000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000012')
on conflict do nothing;
