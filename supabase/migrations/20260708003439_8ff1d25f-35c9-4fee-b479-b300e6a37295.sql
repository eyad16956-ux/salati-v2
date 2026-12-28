CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  raw_uname text;
  uname text;
  candidate text;
  n int := 0;
BEGIN
  raw_uname := coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'user');
  uname := lower(regexp_replace(raw_uname, '[^a-z0-9_\.]', '', 'g'));
  IF uname IS NULL OR length(uname) < 3 THEN
    uname := 'user' || substr(new.id::text, 1, 8);
  END IF;

  candidate := uname;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate) LOOP
    n := n + 1;
    candidate := uname || n::text;
    IF n > 50 THEN
      candidate := uname || substr(md5(random()::text), 1, 6);
      EXIT;
    END IF;
  END LOOP;

  BEGIN
    INSERT INTO public.profiles (id, username, invite_code)
    VALUES (new.id, candidate, public.gen_invite_code())
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    -- لا تمنع إنشاء الحساب حتى لو فشل إدراج الملف
    RAISE WARNING 'profile insert failed for %: %', new.id, SQLERRM;
  END;

  BEGIN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, 'user')
    ON CONFLICT DO NOTHING;

    IF candidate = 'admin' OR candidate = 'eyad#2011@e' OR lower(raw_uname) = 'eyadmohammed' THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (new.id, 'admin')
      ON CONFLICT DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'role insert failed for %: %', new.id, SQLERRM;
  END;

  RETURN new;
END;
$function$;