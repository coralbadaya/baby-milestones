import {
  migrateLegacyShoppingSplit,
  SHOPPING_CHECKS_KEY,
} from '../utils/cloudMerge';
import { useCloudChecks } from './useCloudChecks';

function loadLocal() {
  migrateLegacyShoppingSplit();
  try {
    const raw = localStorage.getItem(SHOPPING_CHECKS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function useShoppingChecks(babyProfileId) {
  return useCloudChecks({
    babyProfileId,
    storageKey: SHOPPING_CHECKS_KEY,
    loadLocal,
    domain: 'shopping',
    table: 'shopping_checks',
    idColumn: 'item_id',
    rpc: 'upsert_shopping_checks',
    failMessage: "Couldn't save your checklist tick.",
  });
}

export default useShoppingChecks;
