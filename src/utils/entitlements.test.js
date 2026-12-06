import { describe, it, expect } from 'vitest';
import { buildEntitlementState, canUseFeature } from './entitlements';
import { PLUS_PROMO_OPEN, PREMIUM_FEATURES } from '../constants/premium';

describe('buildEntitlementState', () => {
  it('allows unlimited uploads for Plus', () => {
    const state = buildEntitlementState(
      { status: 'active', plan: 'plus' },
      { photos_used_this_month: 50, stories_generated_total: 10 },
    );
    expect(state.isPlus).toBe(true);
    expect(state.photos.canUpload).toBe(true);
    expect(state.stories.canGenerate).toBe(true);
  });

  it('opens Plus features on a free account while the promo is on', () => {
    const state = buildEntitlementState(
      { status: 'free', plan: 'free' },
      { photos_used_this_month: 2, stories_generated_total: 5, voice_notes_stored_count: 3 },
    );
    expect(state.isPlus).toBe(PLUS_PROMO_OPEN);
    expect(state.photos.canUpload).toBe(PLUS_PROMO_OPEN);
    expect(state.stories.canGenerate).toBe(PLUS_PROMO_OPEN);
    expect(state.voiceNotes.canRecord).toBe(PLUS_PROMO_OPEN);
    expect(state.flipBookFull).toBe(PLUS_PROMO_OPEN);
    expect(canUseFeature(state, PREMIUM_FEATURES.aiStory)).toBe(PLUS_PROMO_OPEN);
  });
});
