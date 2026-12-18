import { memoryPublicSlug } from './communityUrls';

/** @typedef {import('../types/community').Recipe} Recipe */
/** @typedef {import('../types/community').ParentingTip} ParentingTip */
/** @typedef {import('../types/community').Memory} Memory */

/**
 * @param {Record<string, unknown>} row
 * @returns {Recipe}
 */
export function rowToRecipe(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    videoUrl: row.video_url ?? undefined,
    aiVideoUrl: row.ai_video_url ?? undefined,
    thumbnail: row.thumbnail ?? undefined,
    prepTime: row.prep_time ?? '',
    ageRange: row.age_range ?? '',
    ageMinMonths: row.age_min_months ?? undefined,
    ingredients: row.ingredients ?? [],
    steps: row.steps ?? [],
    nutritionTip: row.nutrition_tip ?? undefined,
    tags: row.tags ?? [],
    mealType: row.meal_type ?? undefined,
  };
}

/**
 * @param {Partial<Recipe> & { id: string }} recipe
 * @returns {Record<string, unknown>}
 */
export function recipeToRow(recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? null,
    video_url: recipe.videoUrl ?? null,
    ai_video_url: recipe.aiVideoUrl ?? null,
    thumbnail: recipe.thumbnail ?? null,
    prep_time: recipe.prepTime ?? '',
    age_range: recipe.ageRange ?? '',
    age_min_months: recipe.ageMinMonths ?? null,
    ingredients: recipe.ingredients ?? [],
    steps: recipe.steps ?? [],
    nutrition_tip: recipe.nutritionTip ?? null,
    tags: recipe.tags ?? [],
    meal_type: recipe.mealType ?? null,
    updated_at: new Date().toISOString(),
  };
}

/**
 * @param {Record<string, unknown>} row
 * @returns {ParentingTip}
 */
export function rowToTip(row) {
  return {
    id: row.id,
    title: row.title,
    tagline: row.tagline ?? '',
    preview: row.preview ?? '',
    content: row.content ?? '',
    ageRange: row.age_range ?? '',
    ageMinMonths: row.age_min_months ?? undefined,
    ageMaxMonths: row.age_max_months ?? undefined,
    category: row.category,
    tags: row.tags ?? [],
  };
}

/**
 * @param {Partial<ParentingTip> & { id: string, category: string }} tip
 * @returns {Record<string, unknown>}
 */
export function tipToRow(tip) {
  return {
    id: tip.id,
    title: tip.title,
    tagline: tip.tagline ?? null,
    preview: tip.preview ?? '',
    content: tip.content ?? '',
    age_range: tip.ageRange ?? '',
    age_min_months: tip.ageMinMonths ?? null,
    age_max_months: tip.ageMaxMonths ?? null,
    category: tip.category,
    tags: tip.tags ?? [],
    updated_at: new Date().toISOString(),
  };
}

/**
 * @param {Record<string, unknown>} row
 * @param {import('../types/community').MemoryComment[]} [comments]
 * @returns {Memory}
 */
export function rowToMemory(row, comments = []) {
  const reactions = row.reactions && typeof row.reactions === 'object'
    ? row.reactions
    : { heart: 0, celebrate: 0, support: 0 };

  return {
    id: memoryPublicSlug(row),
    type: row.type,
    title: row.title,
    content: row.content,
    babyAge: row.baby_age ?? undefined,
    tags: row.tags ?? [],
    createdAt: row.created_at,
    reactions: {
      heart: Number(reactions.heart) || 0,
      celebrate: Number(reactions.celebrate) || 0,
      support: Number(reactions.support) || 0,
    },
    // Absent until the engagement migration adds the column; zero until then.
    shares: Number(row.share_count) || 0,
    comments: comments.map((c, i) => ({
      id: c.id ?? i,
      text: c.text,
      author: c.author ?? c.author_name ?? 'Anonymous',
      timestamp: c.timestamp ?? c.created_at,
      parentId: c.parentId ?? c.parent_id ?? null,
    })),
  };
}

/**
 * Comments as threads: each top-level comment (oldest first) with its replies
 * (oldest first). A reply whose parent is missing shows as a top-level comment.
 * @param {import('../types/community').MemoryComment[]} comments
 * @returns {{ comment: import('../types/community').MemoryComment, replies: import('../types/community').MemoryComment[] }[]}
 */
export function threadComments(comments = []) {
  const byTime = (a, b) => new Date(a.timestamp) - new Date(b.timestamp);
  const ids = new Set(comments.map((c) => c.id));
  const tops = comments.filter((c) => !c.parentId || !ids.has(c.parentId)).sort(byTime);
  return tops.map((comment) => ({
    comment,
    replies: comments.filter((c) => c.parentId === comment.id).sort(byTime),
  }));
}

/**
 * Months from a free-text baby age: "6 months" → 6, "1 year" → 12,
 * "1 year 3 months" → 15, "2 weeks" → 0. Null when no number is found.
 * @param {string} [age]
 * @returns {number | null}
 */
export function babyAgeMonths(age) {
  if (!age) return null;
  const text = String(age).toLowerCase();
  const years = text.match(/(\d+(?:\.\d+)?)\s*(?:y|yr|yrs|year|years)\b/);
  const months = text.match(/(\d+)\s*(?:m|mo|mos|month|months)\b/);
  const weeks = text.match(/(\d+)\s*(?:w|wk|wks|week|weeks)\b/);
  if (!years && !months && !weeks) {
    const bare = text.match(/^\s*(\d+)\s*$/);
    return bare ? Number(bare[1]) : null;
  }
  return Math.round((years ? Number(years[1]) * 12 : 0)
    + (months ? Number(months[1]) : 0)
    + (weeks ? Number(weeks[1]) / 4.35 : 0));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The posts Today shows: a parent sees what is closest to their own baby's
 * age, then what other parents are talking about, then what is new.
 * Score: age within 2 months (+6, +3 within 4), engagement from the last
 * 14 days (likes + 2 × comments, capped), and freshness (up to +3 this week).
 * @param {import('../types/community').Memory[]} memories
 * @param {number | null | undefined} currentMonth
 * @param {{ limit?: number, now?: Date }} [opts]
 * @returns {import('../types/community').Memory[]}
 */
export function pickTodayPosts(memories = [], currentMonth, { limit = 3, now = new Date() } = {}) {
  const score = (m) => {
    let points = 0;
    const age = babyAgeMonths(m.babyAge);
    if (currentMonth && age !== null) {
      const gap = Math.abs(age - currentMonth);
      if (gap <= 2) points += 6;
      else if (gap <= 4) points += 3;
    }
    const days = (now - new Date(m.createdAt)) / DAY_MS;
    const r = m.reactions || {};
    const likes = (r.heart || 0) + (r.celebrate || 0) + (r.support || 0);
    const talk = likes + 2 * (m.comments?.length || 0);
    points += Math.min(talk, 20) / (days <= 14 ? 4 : 10);
    if (days <= 7) points += 3 * (1 - Math.max(days, 0) / 7);
    return points;
  };
  return [...memories]
    .map((m) => ({ m, s: score(m) }))
    .sort((a, b) => b.s - a.s || new Date(b.m.createdAt) - new Date(a.m.createdAt))
    .slice(0, limit)
    .map(({ m }) => m);
}

/**
 * The newest comment or reply on a post, for a one-line preview.
 * @param {import('../types/community').Memory} memory
 */
export function latestComment(memory) {
  const list = memory?.comments || [];
  if (!list.length) return null;
  return list.reduce((a, b) => (new Date(b.timestamp) > new Date(a.timestamp) ? b : a));
}

/**
 * @param {string} status
 * @returns {string}
 */
export function memoryStatusLabel(status) {
  const labels = {
    pending: 'Pending',
    published: 'Published',
    hidden: 'Hidden',
  };
  return labels[status] || status;
}

/**
 * @param {Partial<{
 *   type: string,
 *   title: string,
 *   content: string,
 *   baby_age: string | null,
 *   tags: string[],
 *   status: string,
 *   featured: boolean,
 *   author_name: string | null,
 * }>} patch
 * @returns {Record<string, unknown>}
 */
export function memoryPatchToRow(patch) {
  /** @type {Record<string, unknown>} */
  const row = { updated_at: new Date().toISOString() };
  if (patch.type !== undefined) row.type = patch.type;
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.content !== undefined) row.content = patch.content;
  if (patch.baby_age !== undefined) row.baby_age = patch.baby_age || null;
  if (patch.tags !== undefined) row.tags = patch.tags;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.featured !== undefined) row.featured = patch.featured;
  if (patch.author_name !== undefined) row.author_name = patch.author_name || null;
  return row;
}
