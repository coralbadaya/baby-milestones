import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import {
  checksToRpcItems,
  isDomainMerged,
  markDomainMerged,
  unionChecks,
} from '../utils/cloudMerge';
import {
  addPending,
  clearPending,
  readPending,
  runCloudWrite,
} from '../utils/cloudSave';

const DEBOUNCE_MS = 300;

/**
 * A set of ticks (milestones or shopping items) for the child being worked on.
 *
 * Signed out, ticks live in this browser. Signed in, the database is the source
 * of truth, and every tick also waits in the pending queue until the database
 * confirms it, so a reload or a failed save never loses it.
 *
 * @param {{
 *   babyProfileId: string | null,
 *   storageKey: string,             // this browser's copy
 *   loadLocal: () => Record<string, boolean>,
 *   domain: 'milestones' | 'shopping',
 *   table: string,                  // e.g. 'milestone_checks'
 *   idColumn: string,               // e.g. 'milestone_id'
 *   rpc: string,                    // e.g. 'upsert_milestone_checks'
 *   failMessage: string,
 *   onCheck?: (id: string) => void, // after a tick is turned on
 * }} options
 */
export function useCloudChecks({
  babyProfileId,
  storageKey,
  loadLocal,
  domain,
  table,
  idColumn,
  rpc,
  failMessage,
  onCheck,
}) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id || null;
  const [checkedItems, setCheckedItems] = useState(loadLocal);
  // The latest ticks, so two quick taps in one frame both count.
  const checkedRef = useRef(checkedItems);
  const debounceRef = useRef(null);
  const flushRef = useRef(() => {});

  useEffect(() => {
    checkedRef.current = checkedItems;
    localStorage.setItem(storageKey, JSON.stringify(checkedItems));
  }, [storageKey, checkedItems]);

  /** Send everything queued for this child. */
  const flush = useCallback(async () => {
    clearTimeout(debounceRef.current);
    if (!userId || !babyProfileId) return;
    const pending = readPending(domain, babyProfileId);
    if (!Object.keys(pending).length) return;
    const result = await runCloudWrite(
      () => supabase.rpc(rpc, { p_baby_id: babyProfileId, p_items: checksToRpcItems(pending) }),
      { failMessage, onRetry: () => { flushRef.current(); } },
    );
    if (result.ok) clearPending(domain, babyProfileId, pending);
  }, [userId, babyProfileId, domain, rpc, failMessage]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  // Leaving the page or switching tabs sends what is waiting instead of dropping it.
  useEffect(() => {
    const sendNow = () => {
      if (document.visibilityState === 'hidden') flushRef.current();
    };
    const onHide = () => flushRef.current();
    document.addEventListener('visibilitychange', sendNow);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', sendNow);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  // Load this child's ticks; anything still queued is laid on top and sent again.
  useEffect(() => {
    if (authLoading || !userId || !babyProfileId) return undefined;
    let cancelled = false;

    async function sync() {
      const { data, error } = await supabase
        .from(table)
        .select(`${idColumn}, checked`)
        .eq('baby_profile_id', babyProfileId);
      if (cancelled || error) return;

      const cloudIds = (data || []).filter((r) => r.checked).map((r) => r[idColumn]);
      let next;
      if (!isDomainMerged(userId, domain)) {
        // First sign-in on this device: keep what was ticked before signing in.
        next = unionChecks(loadLocal(), cloudIds);
        addPending(domain, babyProfileId, next);
        markDomainMerged(userId, domain);
      } else {
        next = {};
        for (const id of cloudIds) next[id] = true;
      }
      const pending = readPending(domain, babyProfileId);
      next = { ...next, ...pending };
      if (cancelled) return;
      setCheckedItems(next);
      if (Object.keys(pending).length) flushRef.current();
    }

    sync();
    return () => {
      cancelled = true;
    };
    // loadLocal is a module-level function in each caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, babyProfileId, authLoading, domain, table, idColumn]);

  const toggleCheck = useCallback((id) => {
    const turningOn = !checkedRef.current[id];
    const next = { ...checkedRef.current, [id]: turningOn };
    checkedRef.current = next;
    setCheckedItems(next);
    if (turningOn) onCheck?.(id);
    if (userId && babyProfileId) {
      addPending(domain, babyProfileId, { [id]: turningOn });
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => { flushRef.current(); }, DEBOUNCE_MS);
    }
  }, [userId, babyProfileId, domain, onCheck]);

  return { checkedItems, toggleCheck };
}

export default useCloudChecks;
