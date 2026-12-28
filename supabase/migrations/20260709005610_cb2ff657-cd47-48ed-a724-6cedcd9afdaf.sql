
-- 1) code generator
CREATE OR REPLACE FUNCTION public.gen_community_code()
RETURNS TEXT LANGUAGE plpgsql SET search_path=public AS $$
DECLARE c TEXT;
BEGIN
  LOOP
    c := upper(substr(md5(random()::text || clock_timestamp()::text),1,6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.communities WHERE join_code = c);
  END LOOP;
  RETURN c;
END $$;

-- 2) communities
CREATE TABLE public.communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  join_code TEXT UNIQUE NOT NULL DEFAULT public.gen_community_code(),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.communities TO authenticated;
GRANT ALL ON public.communities TO service_role;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read communities" ON public.communities FOR SELECT TO authenticated USING (true);
CREATE POLICY "create communities" ON public.communities FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "creator update" ON public.communities FOR UPDATE TO authenticated USING (auth.uid() = created_by);
CREATE POLICY "creator delete" ON public.communities FOR DELETE TO authenticated USING (auth.uid() = created_by);

-- 3) members
CREATE TABLE public.community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (community_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.community_members TO authenticated;
GRANT ALL ON public.community_members TO service_role;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read members" ON public.community_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "join community" ON public.community_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "leave community" ON public.community_members FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 4) trigger: creator auto-joins
CREATE OR REPLACE FUNCTION public.add_creator_as_member()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.community_members (community_id, user_id)
  VALUES (NEW.id, NEW.created_by)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER community_add_creator
AFTER INSERT ON public.communities
FOR EACH ROW EXECUTE FUNCTION public.add_creator_as_member();

-- 5) profile cascade on user delete (idempotent)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey
  FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
