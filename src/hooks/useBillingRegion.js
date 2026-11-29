import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { BILLING_REGIONS } from '../constants/premium';

const CACHE_KEY = 'yarntrailsBillingRegion';

/**
 * @returns {{
 *   region: 'IN' | 'ROW' | null,
 *   currency: string | null,
 *   provider: string | null,
 *   label: string | null,
 *   country: string | null,
 *   source: string | null,
 *   loading: boolean,
 *   refresh: () => Promise<void>,
 * }}
 */
const REGION_META = {
  IN: { region: 'IN', ...BILLING_REGIONS.IN },
  ROW: { region: 'ROW', ...BILLING_REGIONS.ROW },
};
const LOOKUP_TIMEOUT_MS = 2000;

/** Best guess before (or without) the server: India for an Indian time zone or locale. */
export function guessBillingRegion(timeZone, languages = []) {
  if (/^Asia\/(Kolkata|Calcutta)$/.test(timeZone || '')) return 'IN';
  if (languages.some((lang) => /-IN$/i.test(lang || ''))) return 'IN';
  return 'ROW';
}

function guessedState(source = 'guess') {
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* old browser */
  }
  const languages = typeof navigator !== 'undefined' ? [...(navigator.languages || []), navigator.language] : [];
  return { ...REGION_META[guessBillingRegion(timeZone, languages)], country: null, source, loading: false };
}

export function useBillingRegion() {
  // Never a loading state: start from the cache or a guess, then the server refines it.
  const [state, setState] = useState(() => {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached?.region) return { ...cached, loading: false };
      }
    } catch {
      /* ignore */
    }
    return guessedState();
  });

  const refresh = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = {};
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
      const res = await fetch('/api/billing-region', { headers, credentials: 'include', signal: controller.signal })
        .finally(() => clearTimeout(timer));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Region lookup failed');
      const next = {
        loading: false,
        region: data.region,
        currency: data.currency,
        provider: data.provider,
        label: data.label,
        country: data.country,
        source: data.source,
      };
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(next));
      setState(next);
    } catch {
      // Keep a server answer we already have; otherwise use the guess.
      setState((prev) => (prev.source && prev.source !== 'guess' && prev.source !== 'fallback' ? prev : guessedState('fallback')));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  return { ...state, refresh };
}