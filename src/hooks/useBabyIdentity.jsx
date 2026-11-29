import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { ensurePrimaryBabyProfile } from '../utils/babyCloud';
import {
  isDomainMerged,
  markDomainMerged,
  mergeBabyIdentity,
} from '../utils/cloudMerge';
import { loadStoredBabyName, saveStoredBabyName } from '../utils/babyName';
import { trackEvent } from '../utils/analytics';
import { reportSaveFailure } from '../utils/cloudSave';
import { isMissingFunctionError } from '../utils/communityEngagement';
import {
  LOCAL_CHILD_ID,
  MAX_CHILDREN,
  childErrorMessage,
  childToRow,
  isMissingColumnError,
  loadActiveChildId,
  pickActiveChild,
  rowToChild,
  saveActiveChildId,
  sortChildren,
} from '../utils/children';

const BabyIdentityContext = createContext(null);

/** Insert or update a child, retrying without the newer columns if the database lacks them. */
async function writeChildRow(run, row) {
  let result = await run(row);
  if (result.error && isMissingColumnError(result.error)) {
    const plain = { ...row };
    delete plain.relation;
    delete plain.accent;
    result = await run(plain);
  }
  return result;
}

/**
 * The children on this account and the one being worked on.
 *
 * Every tracker takes `babyProfileId` (the selected child), so switching child
 * here switches milestones, firsts, vaccines, shopping and the baby book.
 * `birthDate` and `babyName` always describe the selected child.
 *
 * Signed out, there is one child kept in this browser (LOCAL_CHILD_ID); more
 * than one needs an account.
 */
function useBabyIdentityState() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id || null;
  const [birthDate, setBirthDateState] = useState(() => localStorage.getItem('babyBirthDate') || '');
  const [babyName, setBabyNameState] = useState(() => loadStoredBabyName());
  const [children, setChildren] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  // Bumped by Retry when the account could not be reached.
  const [syncAttempt, setSyncAttempt] = useState(0);

  useEffect(() => {
    if (birthDate) localStorage.setItem('babyBirthDate', birthDate);
    else localStorage.removeItem('babyBirthDate');
  }, [birthDate]);

  useEffect(() => {
    saveStoredBabyName(babyName);
  }, [babyName]);

  /** Make a child the one being worked on, and mirror their details. */
  const showChild = useCallback((child) => {
    if (!child) return;
    setActiveId(child.id);
    saveActiveChildId(child.id);
    setBirthDateState(child.birthDate || '');
    setBabyNameState(child.name || '');
  }, []);

  const loadChildren = useCallback(async (ownerId) => {
    const { data, error } = await supabase
      .from('baby_profiles')
      .select('*')
      .eq('user_id', ownerId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return sortChildren((data || []).map(rowToChild));
  }, []);

  useEffect(() => {
    if (authLoading) return undefined;
    let cancelled = false;

    async function sync() {
      if (!userId) {
        setChildren([]);
        setActiveId(null);
        setLoading(false);
        return;
      }

      try {
        // What this browser holds belongs to whichever child was last picked here.
        // Only seed the primary child from it when no child has been picked yet.
        const storedId = loadActiveChildId();
        let primary = await ensurePrimaryBabyProfile(
          userId,
          storedId ? {} : { name: babyName, birthDate },
        );
        if (cancelled || !primary) return;

        // First sign-in on this device: what was typed before signing in fills the primary child.
        if (!isDomainMerged(userId, 'identity')) {
          const merged = mergeBabyIdentity(babyName, birthDate, primary);
          if (merged.source === 'local' && (merged.birthDate || merged.name)) {
            const patch = {
              name: merged.name || primary.name || 'Baby',
              birth_date: merged.birthDate || null,
              updated_at: new Date().toISOString(),
            };
            await supabase.from('baby_profiles').update(patch).eq('id', primary.id);
            primary = { ...primary, ...patch };
          }
          markDomainMerged(userId, 'identity');
        }

        let list;
        try {
          list = await loadChildren(userId);
        } catch {
          list = [rowToChild(primary)];
        }
        if (cancelled) return;
        // The merged primary may be newer than what the list read back.
        list = list.map((c) => (c.id === primary.id ? { ...c, ...rowToChild(primary) } : c));
        if (!list.some((c) => c.id === primary.id)) list = sortChildren([rowToChild(primary), ...list]);

        setChildren(list);
        showChild(pickActiveChild(list, storedId));
      } catch {
        // Keep what this browser has, and say so: without a child id nothing can sync.
        if (!cancelled) {
          reportSaveFailure(
            "Couldn't reach your account.",
            () => setSyncAttempt((n) => n + 1),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    sync();
    return () => {
      cancelled = true;
    };
    // Intentionally run when auth settles / user changes, not on every name keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, authLoading, syncAttempt]);

  const babyProfileId = userId ? activeId : null;

  const patchChildInList = useCallback((id, patch) => {
    setChildren((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const persistProfile = useCallback(async (patch) => {
    if (!userId) return;
    try {
      let id = babyProfileId;
      if (!id) {
        const profile = await ensurePrimaryBabyProfile(userId, {
          name: babyName,
          birthDate,
        });
        id = profile?.id || null;
        if (id) setActiveId(id);
      }
      if (!id) return;
      await supabase
        .from('baby_profiles')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id);
    } catch {
      /* keep local */
    }
  }, [userId, babyProfileId, babyName, birthDate]);

  const setBirthDate = useCallback((value) => {
    const next = typeof value === 'function' ? value(birthDate) : value;
    setBirthDateState(next);
    if (babyProfileId) patchChildInList(babyProfileId, { birthDate: next || '' });
    persistProfile({ birth_date: next || null });
    if (next) trackEvent('birth_date_set');
  }, [birthDate, babyProfileId, patchChildInList, persistProfile]);

  const setBabyName = useCallback((value) => {
    const next = typeof value === 'function' ? value(babyName) : value;
    setBabyNameState(next);
    if (babyProfileId) patchChildInList(babyProfileId, { name: (next || '').trim() });
    persistProfile({ name: (next || '').trim() || 'Baby' });
  }, [babyName, babyProfileId, patchChildInList, persistProfile]);

  const selectChild = useCallback((id) => {
    const child = children.find((c) => c.id === id);
    if (!child || child.id === activeId) return;
    showChild(child);
    trackEvent('child_switched', { feature: child.relation });
  }, [children, activeId, showChild]);

  /**
   * @param {{ name: string, birthDate?: string, relation?: string, accent?: string }} form
   * @returns {Promise<{ ok: true, child: object } | { ok: false, reason?: string, message: string }>}
   */
  const addChild = useCallback(async (form, { select = true } = {}) => {
    if (!userId) {
      return { ok: false, reason: 'signin', message: 'Sign in to keep more than one child.' };
    }
    if (children.length >= MAX_CHILDREN) {
      return { ok: false, message: childErrorMessage({ hint: 'child_limit' }) };
    }
    const { data, error } = await writeChildRow(
      (row) => supabase.from('baby_profiles').insert(row).select().single(),
      { user_id: userId, is_primary: false, ...childToRow(form) },
    );
    if (error || !data) return { ok: false, message: childErrorMessage(error) };

    // Keep the chosen relation and colour on screen even before the migration has run.
    const child = { ...rowToChild(data), relation: form.relation || 'mine', accent: form.accent || 'peach' };
    setChildren((prev) => sortChildren([...prev, child]));
    if (select) showChild(child);
    trackEvent('child_added', { feature: child.relation });
    return { ok: true, child };
  }, [userId, children.length, showChild]);

  const updateChild = useCallback(async (id, form) => {
    if (!userId) {
      // Signed out: the one child lives in this browser.
      if (form.name !== undefined) setBabyNameState(String(form.name || '').trim());
      if (form.birthDate !== undefined) setBirthDateState(form.birthDate || '');
      return { ok: true };
    }
    const { error } = await writeChildRow(
      (row) => supabase.from('baby_profiles').update(row).eq('id', id),
      { ...childToRow(form), updated_at: new Date().toISOString() },
    );
    if (error) return { ok: false, message: childErrorMessage(error) };

    const patch = {
      name: String(form.name || '').trim(),
      birthDate: form.birthDate || '',
      relation: form.relation || 'mine',
      accent: form.accent || 'peach',
    };
    patchChildInList(id, patch);
    if (id === activeId) {
      setBabyNameState(patch.name);
      setBirthDateState(patch.birthDate);
    }
    return { ok: true };
  }, [userId, activeId, patchChildInList]);

  const removeChild = useCallback(async (id) => {
    if (!userId) return { ok: false, message: 'Sign in to manage children.' };
    if (children.length <= 1) return { ok: false, message: childErrorMessage({ hint: 'last_child' }) };

    let { error } = await supabase.rpc('remove_baby_profile', { p_baby_id: id });
    if (error && isMissingFunctionError(error)) {
      const removed = children.find((c) => c.id === id);
      ({ error } = await supabase.from('baby_profiles').delete().eq('id', id));
      if (!error && removed?.isPrimary) {
        const heir = children.find((c) => c.id !== id);
        if (heir) await supabase.from('baby_profiles').update({ is_primary: true }).eq('id', heir.id);
      }
    }
    if (error) return { ok: false, message: childErrorMessage(error) };

    let list;
    try {
      list = await loadChildren(userId);
    } catch {
      list = children.filter((c) => c.id !== id);
    }
    setChildren(list);
    if (id === activeId || !list.some((c) => c.id === activeId)) {
      showChild(pickActiveChild(list, ''));
    }
    return { ok: true };
  }, [userId, children, activeId, loadChildren, showChild]);

  const activeChild = useMemo(() => {
    if (userId) {
      const found = children.find((c) => c.id === activeId);
      if (found) return { ...found, name: babyName.trim(), birthDate };
      return null;
    }
    return {
      id: LOCAL_CHILD_ID,
      name: babyName.trim(),
      birthDate,
      relation: 'mine',
      accent: 'peach',
      isPrimary: true,
      createdAt: null,
    };
  }, [userId, children, activeId, babyName, birthDate]);

  return {
    birthDate,
    setBirthDate,
    babyName,
    setBabyName,
    babyProfileId,
    loading,
    children,
    activeChild,
    canAddChild: Boolean(userId) && children.length < MAX_CHILDREN,
    selectChild,
    addChild,
    updateChild,
    removeChild,
  };
}

export function BabyIdentityProvider({ children }) {
  const value = useBabyIdentityState();
  return (
    <BabyIdentityContext.Provider value={value}>
      {children}
    </BabyIdentityContext.Provider>
  );
}

export function useBabyIdentity() {
  const ctx = useContext(BabyIdentityContext);
  if (!ctx) {
    throw new Error('useBabyIdentity must be used within BabyIdentityProvider');
  }
  return ctx;
}

export default useBabyIdentity;
