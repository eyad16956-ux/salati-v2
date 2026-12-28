drop policy if exists "anyone insert subscription" on public.push_subscriptions;
drop policy if exists "anyone update by endpoint" on public.push_subscriptions;
drop policy if exists "anyone delete by endpoint" on public.push_subscriptions;
drop policy if exists "anyone read own by endpoint" on public.push_subscriptions;