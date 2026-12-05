-- Basic accounts may generate five AI stories. Plus stays unlimited.
-- The annual-trial offer still fires on the first story only.

create or replace function public.record_story_generation()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_usage public.usage_entitlements;
  v_plus boolean;
  v_limit int := 5;
  v_first_story boolean;
  v_offer_trial boolean;
begin
  if v_user_id is null then
    raise exception 'Sign in to generate a story';
  end if;

  v_plus := public.is_plus_active(v_user_id);
  v_usage := public.ensure_usage_entitlements(v_user_id);

  if not v_plus and v_usage.stories_generated_total >= v_limit then
    return jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'is_plus', false,
      'offer_annual_trial', false
    );
  end if;

  v_first_story := v_usage.stories_generated_total = 0;

  update public.usage_entitlements
  set
    stories_generated_total = stories_generated_total + 1,
    first_story_generated_at = coalesce(first_story_generated_at, now()),
    updated_at = now()
  where user_id = v_user_id;

  v_offer_trial := v_first_story and not v_plus and v_usage.annual_trial_offered_at is null;

  if v_offer_trial then
    update public.usage_entitlements
    set annual_trial_offered_at = now(), updated_at = now()
    where user_id = v_user_id;
  end if;

  return jsonb_build_object(
    'allowed', true,
    'remaining', case when v_plus then -1 else greatest(0, v_limit - v_usage.stories_generated_total - 1) end,
    'is_plus', v_plus,
    'offer_annual_trial', v_offer_trial,
    'first_story', v_first_story
  );
end;
$$;
