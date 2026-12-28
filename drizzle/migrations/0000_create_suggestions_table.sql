CREATE TABLE public.suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  username text,
  title text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

GRANT SELECT, INSERT ON public.suggestions TO anon, authenticated;
GRANT ALL ON public.suggestions TO service_role;

ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read approved or own suggestions"
  ON public.suggestions FOR SELECT
  TO anon, authenticated
  USING (status = 'approved' OR user_id = auth.uid());

CREATE POLICY "Anyone can submit a suggestion"
  ON public.suggestions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE INDEX idx_suggestions_created ON public.suggestions (created_at DESC);