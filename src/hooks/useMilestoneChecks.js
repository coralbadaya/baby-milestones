import { useCallback } from 'react';
import { monthFromMilestoneId } from '../utils/analyticsEvents';
import { trackEvent } from '../utils/analytics';
import {
  checkedIds,
  migrateLegacyShoppingSplit,
  MILESTONE_CHECKS_KEY,
} from '../utils/cloudMerge';
import { useCloudChecks } from './useCloudChecks';

function loadLocal() {
  migrateLegacyShoppingSplit();
  try {
    const raw = localStorage.getItem(MILESTONE_CHECKS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function useMilestoneChecks(babyProfileId) {
  const onCheck = useCallback((id) => {
    const month = monthFromMilestoneId(id);
    trackEvent('milestone_checked', month ? { month } : {});
  }, []);

  const { checkedItems, toggleCheck } = useCloudChecks({
    babyProfileId,
    storageKey: MILESTONE_CHECKS_KEY,
    loadLocal,
    domain: 'milestones',
    table: 'milestone_checks',
    idColumn: 'milestone_id',
    rpc: 'upsert_milestone_checks',
    failMessage: "Couldn't save your milestone tick.",
    onCheck,
  });

  return { checkedItems, toggleCheck, checkedCount: checkedIds(checkedItems).length };
}

export default useMilestoneChecks;
