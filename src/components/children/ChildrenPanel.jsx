import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../Icon';
import ChildAvatar from './ChildAvatar';
import ChildSheet from './ChildSheet';
import BirthDatePicker from '../BirthDatePicker';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { interact } from '../../utils/haptics';
import {
  MAX_CHILDREN,
  childAgeShort,
  childDisplayName,
  relationInfo,
} from '../../utils/children';

/** "11 mo · Grandchild" */
function rowMeta(child) {
  const age = childAgeShort(child.birthDate);
  const relation = relationInfo(child.relation).short;
  return age ? `${age} · ${relation}` : relation;
}

/** Account → Children: every child on the account, which one is open, add / edit / switch. */
function ChildrenPanel() {
  const { children, activeChild, selectChild, canAddChild, updateChild } = useBabyIdentity();
  const [dateError, setDateError] = useState('');
  const { hash } = useLocation();
  const [sheet, setSheet] = useState(null); // null | 'add' | child
  const panelRef = useRef(null);

  const saveBirthday = async (child, iso) => {
    setDateError('');
    const result = await updateChild(child.id, { ...child, birthDate: iso });
    if (!result.ok) setDateError(result.message);
    else interact('check', 'success');
  };

  // "Manage children" links here.
  useEffect(() => {
    if (hash !== '#children') return;
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [hash]);

  return (
    <section
      id="children"
      ref={panelRef}
      className="account-panel account-panel--children card-accent-top"
      aria-labelledby="account-children-title"
    >
      <h2 id="account-children-title" className="account-panel__title">Children</h2>
      <p className="account-panel__meta">
        Each child keeps their own milestones, vaccines, firsts and baby book. Today and My Baby
        show the one marked <strong>Open</strong>; switch any time from the top of the page.
      </p>

      <ul className="kid-list">
        {children.map((child, index) => {
          const on = child.id === activeChild?.id;
          const name = childDisplayName(child, index);
          return (
            <li key={child.id} className={`kid-row kid-accent--${child.accent}${on ? ' is-on' : ''}`}>
              <ChildAvatar name={child.name} accent={child.accent} />
              <span className="kid-row__copy">
                <span className="kid-row__name">
                  <span id={`kid-row-${child.id}`}>{name}</span>
                  {on && <span className="kid-row__badge">Open</span>}
                </span>
                <span className="kid-row__meta">{rowMeta(child)}</span>
                <BirthDatePicker
                  value={child.birthDate}
                  onChange={(iso) => saveBirthday(child, iso)}
                  labelId={`kid-row-${child.id}`}
                  variant="chip"
                  prefix="Born"
                  placeholder="Add birthday"
                  subjectName={child.name.split(/\s+/)[0]}
                  confirmLabel="Save birthday"
                />
              </span>
              <span className="kid-row__actions">
                {!on && (
                  <button
                    type="button"
                    className="kid-row__btn kid-row__btn--primary"
                    onClick={() => { interact('tap', 'selection'); selectChild(child.id); }}
                    aria-label={`Open ${name}`}
                  >
                    Open
                  </button>
                )}
                <button
                  type="button"
                  className="kid-row__btn"
                  onClick={() => { interact('tap', 'light'); setSheet(child); }}
                  aria-label={`Edit ${name}`}
                >
                  <Icon name="pencil" size={16} />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {dateError && <p className="kid-form__error" role="alert">{dateError}</p>}

      {canAddChild ? (
        <button type="button" className="kid-add" onClick={() => { interact('tap', 'light'); setSheet('add'); }}>
          <span className="kid-add__icon" aria-hidden="true"><Icon name="plus" size={20} /></span>
          <span className="kid-add__copy">
            <span className="kid-add__title">Add a child</span>
            <span className="kid-add__sub">Your own, or a little one you are making a book for as a gift.</span>
          </span>
        </button>
      ) : children.length >= MAX_CHILDREN ? (
        <p className="account-panel__meta">One account keeps up to {MAX_CHILDREN} children.</p>
      ) : null}

      {sheet && (
        <ChildSheet
          child={sheet === 'add' ? null : sheet}
          signedIn
          onClose={() => setSheet(null)}
        />
      )}
    </section>
  );
}

export default ChildrenPanel;
