-- أمن: إغلاق تصعيد الصلاحيات عند التسجيل (privilege escalation through signup).
--
-- النسخ القديمة من public.handle_new_user (الملفات 20260707001418 و 20260708003439)
-- كانت تمنح دور 'admin' تلقائياً لأي حساب جديد اسم المستخدم بتاعه:
--   'admin' أو 'eyad#2011@e' أو 'eyadmohammed'
-- يعني أي حد يعمل حساب بالاسم ده يبقى أدمن من غير أي صلاحية حقيقية.
--
-- الملف ده بيستبدل الدالة بآخر نسخة منها (بعد تنظيف الاسم + ضمان التفرّد)
-- من غير أي منح أدمن تلقائي. الأدوار بعد كده بتتدار يدوياً في user_roles.
--
-- لسه مش متطبّق على قاعدة البيانات، ومحتاج موافقة المالك وتشغيل يدوي.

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
    -- كل حساب جديد يبدأ بدور 'user' فقط. مفيش أي منح أدمن تلقائي.
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, 'user')
    ON CONFLICT DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'role insert failed for %: %', new.id, SQLERRM;
  END;

  RETURN new;
END;
$function$;

-- مراجعة يدوية بعد التشغيل (مش تلقائي، عشان مايتقفلش حساب المالك):
-- SELECT ur.user_id, p.username, ur.role
-- FROM public.user_roles ur
-- LEFT JOIN public.profiles p ON p.id = ur.user_id
-- WHERE ur.role = 'admin'
-- ORDER BY p.username;
