import { useEffect, useMemo, useRef, useState } from 'react';
import MemoryCard from './MemoryCard';
import TagFilterBar from './TagFilterBar';
import Icon from '../Icon';
import { interact } from '../../utils/haptics';
import { buildTagOptions } from '../../utils/tagFilters';
import { MEMORY_TYPE_FILTERS, filterMemory } from '../../utils/memoryFilters';
import { memoryMatchesPermalink } from '../../utils/communityUrls';
import {
  clampPage,
  pageCount,
  pageItems,
  pageOfItem,
  pageRangeLabel,
  pageWindow,
} from '../../utils/communityEngagement';

function MemoryFeed({ memories, itemId, canComment, onReact, onAddComment, onShare }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [openedItem, setOpenedItem] = useState(null);
  const listRef = useRef(null);

  const tagOptions = useMemo(
    () => buildTagOptions(memories, (m) => m.tags, { allLabel: 'All tags' }),
    [memories]
  );

  const filtered = useMemo(() => {
    const sorted = [...memories].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    return sorted.filter((m) => filterMemory(m, { type: typeFilter, tag: tagFilter }));
  }, [memories, typeFilter, tagFilter]);

  const totalPages = pageCount(filtered.length);
  const currentPage = clampPage(page, filtered.length);
  const visible = pageItems(filtered, currentPage);

  // A link to one post clears the filters and opens the page that post is on, once.
  if (itemId && openedItem !== itemId) {
    const newestFirst = [...memories].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const linkedPage = pageOfItem(newestFirst, (m) => memoryMatchesPermalink(m, itemId));
    if (linkedPage) {
      setOpenedItem(itemId);
      setTypeFilter('all');
      setTagFilter('all');
      setPage(linkedPage);
    }
  }

  useEffect(() => {
    if (!itemId) return;
    const match = memories.find((m) => memoryMatchesPermalink(m, itemId));
    if (!match) return;
    const el = document.getElementById(`community-memory-${match.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [itemId, memories, filtered, currentPage]);

  const chooseType = (id) => {
    setTypeFilter(id);
    setPage(1);
  };
  const chooseTag = (id) => {
    setTagFilter(id);
    setPage(1);
  };
  const goToPage = (next) => {
    interact('tap', 'selection');
    setPage(clampPage(next, filtered.length));
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const hasFilters = typeFilter !== 'all' || tagFilter !== 'all';
  const showTagSidebar = tagOptions.length > 1;

  if (memories.length === 0) {
    return (
      <div className="community-empty">
        <Icon name="speech-bubble" size={48} className="community-empty-icon" />
        <h3>Be the first to share!</h3>
        <p>Tap <strong>+ Create</strong> to post a memory, tip, or milestone moment.</p>
      </div>
    );
  }

  return (
    <div className={`memory-feed${showTagSidebar ? ' memory-feed--with-tags' : ''}`}>
      <div className="memory-feed__main" ref={listRef}>
        <div className="community-section-filters">
          <p className="community-filter-count" aria-live="polite">
            {pageRangeLabel(currentPage, filtered.length)}
            {filtered.length !== memories.length ? ` (${memories.length} in all)` : ''}
          </p>

          <div className="community-filters" role="tablist" aria-label="Post type">
            {MEMORY_TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === t.id}
                className={`community-filter-btn${typeFilter === t.id ? ' active' : ''}`}
                onClick={() => chooseType(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              className="community-clear-filters"
              onClick={() => {
                chooseType('all');
                chooseTag('all');
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="community-empty community-empty-inline">
            <p>No posts match these filters — try another type or tag.</p>
          </div>
        ) : (
          visible.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              highlighted={memoryMatchesPermalink(memory, itemId)}
              canComment={canComment}
              onReact={onReact}
              onAddComment={onAddComment}
              onShare={onShare}
            />
          ))
        )}

        {totalPages > 1 && (
          <nav className="feed-pagination" aria-label="Pages of posts">
            <button
              type="button"
              className="feed-page-btn feed-page-btn--step"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <Icon name="caret-left" size={16} />
              <span>Previous</span>
            </button>
            <ol className="feed-pages">
              {pageWindow(currentPage, totalPages).map((number, index) => (
                number === null ? (
                  <li key={`gap-${index}`} className="feed-pages__gap" aria-hidden="true">…</li>
                ) : (
                  <li key={number}>
                    <button
                      type="button"
                      className={`feed-page-btn${number === currentPage ? ' is-current' : ''}`}
                      aria-label={`Page ${number} of ${totalPages}`}
                      aria-current={number === currentPage ? 'page' : undefined}
                      onClick={() => goToPage(number)}
                    >
                      {number}
                    </button>
                  </li>
                )
              ))}
            </ol>
            <button
              type="button"
              className="feed-page-btn feed-page-btn--step"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <span>Next</span>
              <Icon name="caret-right" size={16} />
            </button>
          </nav>
        )}
      </div>

      {showTagSidebar && (
        <aside className="memory-feed__tags" aria-label="Filter by tag">
          <p className="memory-feed__tags-title">Tags</p>
          <TagFilterBar
            options={tagOptions}
            selected={tagFilter}
            onSelect={chooseTag}
            label="Memory tags"
            className="tag-filter-bar--sidebar"
          />
        </aside>
      )}
    </div>
  );
}

export default MemoryFeed;
