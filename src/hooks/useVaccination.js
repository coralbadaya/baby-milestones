import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { isDomainMerged, markDomainMerged } from '../utils/cloudMerge';
import {
  addPending,
  clearPending,
  readPending,
  runCloudWrite,
} from '../utils/cloudSave';

const SCHEDULE_KEY = 'babyVaccineScheduleType';
const RECORDS_KEY = 'babyVaccineRecords';
const CUSTOM_KEY = 'babyCustomVaccines';
const REMINDER_KEY = 'babyVaccineReminderDays';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function rowsToRecords(rows) {
  const records = {};
  for (const row of rows || []) {
    if (!records[row.schedule_type]) records[row.schedule_type] = {};
    records[row.schedule_type][row.vaccine_id] = {
      status: row.status,
      date: row.given_on || undefined,
      notes: row.notes || undefined,
    };
  }
  return records;
}

function unionRecords(local, cloud) {
  const next = { ...(local || {}) };
  for (const [schedule, items] of Object.entries(cloud || {})) {
    next[schedule] = { ...(next[schedule] || {}) };
    for (const [id, rec] of Object.entries(items || {})) {
      const existing = next[schedule][id];
      if (!existing || existing.status === 'pending') next[schedule][id] = rec;
      else if (rec.status === 'done' || rec.status === 'skipped') next[schedule][id] = rec;
    }
  }
  return next;
}

/** Pending-queue key for one dose. */
const doseKey = (schedule, vaccineId) => `${schedule}|${vaccineId}`;

/** Doses that differ between two record maps, as pending-queue entries. */
export function changedDoses(prev, next) {
  const changed = {};
  for (const [schedule, items] of Object.entries(next || {})) {
    for (const [vaccineId, rec] of Object.entries(items || {})) {
      const before = prev?.[schedule]?.[vaccineId];
      if (JSON.stringify(before) !== JSON.stringify(rec)) changed[doseKey(schedule, vaccineId)] = rec;
    }
  }
  return changed;
}

/** Lay queued doses over a record map. */
export function applyPendingDoses(records, pending) {
  const next = { ...(records || {}) };
  for (const [key, rec] of Object.entries(pending || {})) {
    const [schedule, vaccineId] = key.split('|');
    next[schedule] = { ...(next[schedule] || {}), [vaccineId]: rec };
  }
  return next;
}

function doseRow(babyProfileId, userId, key, rec) {
  const [schedule, vaccineId] = key.split('|');
  return {
    baby_profile_id: babyProfileId,
    user_id: userId,
    schedule_type: schedule,
    vaccine_id: vaccineId,
    status: rec?.status || 'pending',
    given_on: rec?.date || null,
    notes: rec?.notes || null,
    updated_at: new Date().toISOString(),
  };
}

export function useVaccination(babyProfileId) {
  const { user, loading: authLoading } = useAuth();
  const [scheduleType, setScheduleTypeState] = useState(
    () => localStorage.getItem(SCHEDULE_KEY) || 'india',
  );
  const [vaccineRecords, setVaccineRecordsState] = useState(() => readJson(RECORDS_KEY, {}));
  const [customVaccines, setCustomVaccinesState] = useState(() => readJson(CUSTOM_KEY, []));
  const [reminderDays, setReminderDaysState] = useState(() => readJson(REMINDER_KEY, 7));
  const recordsRef = useRef(vaccineRecords);
  const flushRef = useRef(() => {});
  const userId = user?.id || null;

  /** Send every dose still queued for this child. */
  const flushDoses = useCallback(async () => {
    if (!userId || !babyProfileId) return;
    const pending = readPending('vaccines', babyProfileId);
    const keys = Object.keys(pending);
    if (!keys.length) return;
    const result = await runCloudWrite(
      () => supabase.from('vaccine_records').upsert(
        keys.map((key) => doseRow(babyProfileId, userId, key, pending[key])),
        { onConflict: 'baby_profile_id,schedule_type,vaccine_id' },
      ),
      { failMessage: "Couldn't save the vaccine dose.", onRetry: () => { flushRef.current(); } },
    );
    if (result.ok) clearPending('vaccines', babyProfileId, pending);
  }, [userId, babyProfileId]);

  useEffect(() => {
    flushRef.current = flushDoses;
  }, [flushDoses]);

  useEffect(() => {
    localStorage.setItem(SCHEDULE_KEY, scheduleType);
  }, [scheduleType]);
  useEffect(() => {
    recordsRef.current = vaccineRecords;
    localStorage.setItem(RECORDS_KEY, JSON.stringify(vaccineRecords));
  }, [vaccineRecords]);
  useEffect(() => {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customVaccines));
  }, [customVaccines]);
  useEffect(() => {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(reminderDays));
  }, [reminderDays]);

  useEffect(() => {
    if (authLoading || !user?.id || !babyProfileId) return undefined;
    let cancelled = false;

    async function sync() {
      const [settingsRes, recordsRes, customRes] = await Promise.all([
        supabase.from('vaccine_settings').select('*').eq('baby_profile_id', babyProfileId).maybeSingle(),
        supabase.from('vaccine_records').select('*').eq('baby_profile_id', babyProfileId),
        supabase.from('custom_vaccines').select('*').eq('baby_profile_id', babyProfileId),
      ]);
      if (cancelled) return;

      const cloudRecords = rowsToRecords(recordsRes.data);
      const cloudCustom = (customRes.data || []).map((r) => r.payload).filter(Boolean);
      const settings = settingsRes.data;

      if (!isDomainMerged(user.id, 'vaccines')) {
        const mergedRecords = applyPendingDoses(
          unionRecords(readJson(RECORDS_KEY, {}), cloudRecords),
          readPending('vaccines', babyProfileId),
        );
        const mergedCustom = cloudCustom.length ? cloudCustom : readJson(CUSTOM_KEY, []);
        const mergedSchedule = settings?.schedule_type || localStorage.getItem(SCHEDULE_KEY) || 'india';
        const mergedReminder = settings?.reminder_days ?? readJson(REMINDER_KEY, 7);

        setVaccineRecordsState(mergedRecords);
        setCustomVaccinesState(mergedCustom);
        setScheduleTypeState(mergedSchedule);
        setReminderDaysState(mergedReminder);

        await supabase.from('vaccine_settings').upsert({
          baby_profile_id: babyProfileId,
          user_id: user.id,
          schedule_type: mergedSchedule,
          reminder_days: mergedReminder,
          updated_at: new Date().toISOString(),
        });

        // Queue everything from before sign-in, then send it.
        addPending('vaccines', babyProfileId, changedDoses({}, mergedRecords));
        flushRef.current();

        if (mergedCustom.length && !cloudCustom.length) {
          await supabase.from('custom_vaccines').insert(
            mergedCustom.map((payload) => ({
              baby_profile_id: babyProfileId,
              user_id: user.id,
              payload,
            })),
          );
        }

        markDomainMerged(user.id, 'vaccines');
      } else {
        if (settings?.schedule_type) setScheduleTypeState(settings.schedule_type);
        if (settings?.reminder_days != null) setReminderDaysState(settings.reminder_days);
        const pending = readPending('vaccines', babyProfileId);
        setVaccineRecordsState(applyPendingDoses(cloudRecords, pending));
        setCustomVaccinesState(cloudCustom);
        if (Object.keys(pending).length) flushRef.current();
      }
    }

    sync();
    return () => {
      cancelled = true;
    };
  }, [user?.id, babyProfileId, authLoading]);

  const persistSettings = useCallback((patch) => {
    if (!user?.id || !babyProfileId) return;
    runCloudWrite(
      () => supabase.from('vaccine_settings').upsert({
        baby_profile_id: babyProfileId,
        user_id: user.id,
        schedule_type: patch.schedule_type ?? scheduleType,
        reminder_days: patch.reminder_days ?? reminderDays,
        updated_at: new Date().toISOString(),
      }),
      { failMessage: "Couldn't save your vaccine settings." },
    );
  }, [user, babyProfileId, scheduleType, reminderDays]);

  const setScheduleType = useCallback((value) => {
    setScheduleTypeState(value);
    persistSettings({ schedule_type: value });
  }, [persistSettings]);

  const setReminderDays = useCallback((value) => {
    setReminderDaysState(value);
    persistSettings({ reminder_days: value });
  }, [persistSettings]);

  const setVaccineRecords = useCallback((updater) => {
    const prev = recordsRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    recordsRef.current = next;
    setVaccineRecordsState(next);
    if (userId && babyProfileId) {
      addPending('vaccines', babyProfileId, changedDoses(prev, next));
      flushRef.current();
    }
  }, [userId, babyProfileId]);

  const customRef = useRef(customVaccines);
  useEffect(() => {
    customRef.current = customVaccines;
  }, [customVaccines]);

  const setCustomVaccines = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(customRef.current) : updater;
    customRef.current = next;
    setCustomVaccinesState(next);
    if (!userId || !babyProfileId) return;
    // Replace this child's custom list: delete, then insert the new one.
    runCloudWrite(async () => {
      const removed = await supabase.from('custom_vaccines').delete().eq('baby_profile_id', babyProfileId);
      if (removed.error || !next.length) return removed;
      return supabase.from('custom_vaccines').insert(
        next.map((payload) => ({ baby_profile_id: babyProfileId, user_id: userId, payload })),
      );
    }, { failMessage: "Couldn't save your custom vaccines." });
  }, [userId, babyProfileId]);

  return {
    scheduleType,
    setScheduleType,
    vaccineRecords,
    setVaccineRecords,
    customVaccines,
    setCustomVaccines,
    reminderDays,
    setReminderDays,
  };
}

export default useVaccination;
