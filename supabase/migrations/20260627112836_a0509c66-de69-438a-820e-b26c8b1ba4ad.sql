-- Explicitly revoke any Data API access to push_subscriptions.
-- This table holds sensitive push endpoint credentials and precise geolocation.
-- It must only be accessed by the server (service_role) via the public push API routes.
REVOKE ALL ON public.push_subscriptions FROM anon;
REVOKE ALL ON public.push_subscriptions FROM authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;

-- Ensure RLS stays on with an explicit deny-all policy for anon/authenticated.
-- (service_role bypasses RLS, so the server endpoints continue to work.)
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Deny all client access to push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Deny all client access to push_subscriptions"
ON public.push_subscriptions
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);