import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RequireAuth from '../components/auth/RequireAuth';
import Icon from '../components/Icon';
import PageHero from '../components/PageHero';
import PageSection from '../components/PageSection';
import { useAuth } from '../context/AuthContext';
import { useBabyIdentity } from '../hooks/useBabyIdentity';
import ChildrenPanel from '../components/children/ChildrenPanel';
import ReplyEmailsSetting from '../components/community/ReplyEmailsSetting';
import { useFirstMoments } from '../hooks/useFirstMoments';
import { useMilestoneChecks } from '../hooks/useMilestoneChecks';
import { countCapturedMoments } from '../data/firsts';
import { VACCINE_SCHEDULES } from '../data/vaccines';
import { supabase } from '../utils/supabaseClient';
import { membershipExpiry, membershipLabel } from '../utils/membership';
import { isEmailVerified } from '../utils/auth';
import { formatBabyAgeLine } from '../utils/babyAge';
import { checkedIds } from '../utils/cloudMerge';
import { computeVaccineStats, getCurrentMonthFromBirthDate, getVaccineAgeMonths } from '../utils/vaccines';
import { interact } from '../utils/haptics';
import { usePageMeta } from '../utils/pageMeta';
import { ROUTES } from '../routes';
import { BRAND_NAME } from '../constants/brand';
import { PLUS_PROMO_ENDS_LABEL, PLUS_PROMO_OPEN } from '../constants/premium';
import ChangeEmail from '../components/account/ChangeEmail';
import { emailChangeNotice } from '../utils/emailChange';
import { INITIAL_HASH, landingNoticeUnseen } from '../utils/initialHash';
import { listMyUpiPayments } from '../utils/upiCheckout';

const QUICK_LINKS = [
  { to: ROUTES.home, icon: 'home', title: 'Today', meta: 'Your daily dashboard', place: 'chip' },
  { to: ROUTES.baby, icon: 'baby', title: 'My Baby', meta: 'Milestones & firsts', place: 'chip' },
  { to: ROUTES.babyBookTab('home'), icon: 'book-open', title: 'Album', meta: 'Months · Special pages · Flipbook', place: 'chip' },
  { to: ROUTES.momCare, icon: 'heart', title: 'My Care', meta: 'Postpartum & self-care', place: 'chip' },
  { to: ROUTES.vaccination, icon: 'medical', title: 'Vaccination', meta: 'Schedules & records' },
  { to: ROUTES.babyMoments, icon: 'camera', title: 'Life firsts', meta: 'Photo journal' },
  { to: ROUTES.progress, icon: 'chart-bar', title: 'Progress', meta: 'Milestone journey' },
  { to: ROUTES.guides, icon: 'book-open', title: 'Guides', meta: 'Articles & research' },
  { to: ROUTES.communityTab('feed'), icon: 'speech-bubble', title: 'Community', meta: 'Feed & tips' },
  { to: ROUTES.essentials, icon: 'shopping-cart', title: 'Essentials', meta: 'Shopping & travel' },
];

const ACCOUNT_TABS = [
  { id: 'go', label: 'Go' },
  { id: 'you', label: 'You' },
  { id: 'more', label: 'More' },
];

function readVaccineSnapshot(birthDate) {
  let scheduleType = 'cdc_us';
  let recordsRoot = {};
  try {
    scheduleType = localStorage.getItem('babyVaccineScheduleType') || scheduleType;
    const raw = localStorage.getItem('babyVaccineRecords');
    recordsRoot = raw ? JSON.parse(raw) : {};
  } catch {
    /* keep defaults */
  }
  const items = VACCINE_SCHEDULES[scheduleType]?.items ?? [];
  const stats = computeVaccineStats(items, recordsRoot[scheduleType] ?? {}, getVaccineAgeMonths(birthDate));
  return { done: stats.done, total: stats.total, due: stats.due + stats.overdue };
}

/** "16 Nov 2026" (or the reader's own order), never the ambiguous 11/16/2026. */
function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Up to two initials for the avatar: from the name, else the email. */
function initialsOf(name, email) {
  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || email || '').slice(0, 1);
  return letters.toUpperCase();
}

function AccountSnapshot({ tiles }) {
  return (
    <div className="account-snapshot" role="list">
      {tiles.map((tile) => (
        <div key={tile.label} className="account-snapshot__tile card-accent-top" role="listitem">
          <Icon name={tile.icon} size={22} className="account-snapshot__icon" />
          <p className="account-snapshot__value">{tile.value}</p>
          <p className="account-snapshot__label">{tile.label}</p>
          {tile.hint ? <p className="account-snapshot__hint">{tile.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}

function AccountContent() {
  usePageMeta({
    title: 'My account',
    description: 'Your Yarn Trails membership, baby profile, and shortcuts across the app.',
    robots: 'noindex, nofollow',
  });

  const {
    user, profile, membership, isPremium, isAdmin, isStaff,
    signOut, updateDisplayName, redeemPromoCode, refreshProfile,
  } = useAuth();
  const { birthDate, babyName, babyProfileId, children } = useBabyIdentity();
  const { checkedItems } = useMilestoneChecks(babyProfileId);
  const { firstMoments } = useFirstMoments(babyProfileId);

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [promoCode, setPromoCode] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  // Back from an email-change link: open You, where the note about it is.
  const [tab, setTab] = useState(() => (landingNoticeUnseen() && emailChangeNotice(INITIAL_HASH) ? 'you' : 'go'));
  const [upiWaiting, setUpiWaiting] = useState(false);
  const chipLinks = QUICK_LINKS.filter((item) => item.place === 'chip');
  const gridLinks = QUICK_LINKS.filter((item) => item.place !== 'chip');

  useEffect(() => {
    if (profile?.display_name) setDisplayName(profile.display_name);
  }, [profile?.display_name]);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    listMyUpiPayments()
      .then((rows) => {
        if (!cancelled) setUpiWaiting(rows.some((row) => row.status === 'pending'));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const expiry = membershipExpiry(membership);
  const label = membershipLabel(membership);
  const currentMonth = birthDate ? getCurrentMonthFromBirthDate(birthDate) : null;
  const ageLine = formatBabyAgeLine(birthDate);
  const vaccineSnap = useMemo(() => readVaccineSnapshot(birthDate), [birthDate]);
  const milestonesDone = checkedIds(checkedItems).length;
  const firstsDone = countCapturedMoments(firstMoments);
  const verified = isEmailVerified(user);
  const greetingName = displayName.trim() || profile?.display_name || user?.email?.split('@')[0] || 'there';

  const snapshotTiles = useMemo(() => {
    const membershipValue = isPremium ? label : (PLUS_PROMO_OPEN ? 'Plus' : 'Basic');
    return [
      {
        icon: 'sparkles',
        label: 'Membership',
        value: membershipValue,
        hint: isPremium && expiry
          ? `Through ${formatDate(expiry)}`
          : (isPremium && membership?.status === 'comp'
            ? 'Founding access'
            : 'See Plus below'),
      },
      {
        icon: 'baby',
        label: babyName?.trim() ? babyName.trim() : 'Baby profile',
        value: ageLine || 'Add birth date',
        hint: children.length > 1
          ? `${children.length} children on this account`
          : (currentMonth ? `Tracking month ${currentMonth}` : 'Syncs across devices when signed in'),
      },
      {
        icon: 'check',
        label: 'Milestones logged',
        value: milestonesDone.toLocaleString(),
        hint: 'Checked on month pages',
      },
      {
        icon: 'camera',
        label: 'Life firsts',
        value: `${firstsDone} saved`,
        hint: vaccineSnap.total
          ? `${vaccineSnap.done}/${vaccineSnap.total} vaccines recorded`
          : 'Photos & notes in My Baby',
      },
    ];
  }, [
    ageLine, babyName, children.length, currentMonth, expiry, firstsDone, isPremium, label,
    membership?.status, milestonesDone, vaccineSnap.done, vaccineSnap.total,
  ]);

  const clearFeedback = () => {
    setMessage(null);
    setError(null);
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    setBusy(true);
    clearFeedback();
    try {
      await updateDisplayName(displayName.trim());
      interact('check', 'success');
      setMessage('Display name saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async (e) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setBusy(true);
    clearFeedback();
    try {
      await redeemPromoCode(promoCode.trim());
      interact('check', 'success');
      setMessage('Access code applied.');
      setPromoCode('');
    } catch (err) {
      setError(err.message);
      interact('tap', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    setBusy(true);
    clearFeedback();
    try {
      const { data, error: exportError } = await supabase.rpc('export_my_data');
      if (exportError) throw exportError;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'yarntrails-data.json';
      a.click();
      URL.revokeObjectURL(url);
      setMessage('Download started.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    clearFeedback();
    try {
      const { data, error: delError } = await supabase.functions.invoke('delete-my-account', {
        body: { confirm: true },
      });
      if (delError) throw delError;
      if (data?.error) throw new Error(data.error);
      interact('tap', 'light');
      await signOut();
    } catch (err) {
      setError(err.message || 'Could not delete account.');
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    interact('tap', 'light');
    await signOut();
  };

  const handleRefreshMembership = async () => {
    if (user) await refreshProfile(user.id);
    setMessage('Membership status refreshed.');
  };

  const onLink = () => interact('tap', 'light');
  const chooseTab = (id) => {
    interact('tap', 'selection');
    setTab(id);
  };

  return (
    <>
      <PageHero
        className="account-hero"
        imageKey="momCare"
        layout="split"
        size="md"
        eyebrow="Your space"
        title={`Hello, ${greetingName}`}
        subtitle="Membership, your children, and one tap to anywhere in Yarn Trails."
      />

      <PageSection surface="ivory" width="wide" className="page-body--with-mobile-nav account-hub">
        {(message || error) && (
          <div
            className={`account-hub__toast${error ? ' account-hub__toast--error' : ''}`}
            role={error ? 'alert' : 'status'}
          >
            {error || message}
          </div>
        )}

        <ChildrenPanel />
        <AccountSnapshot tiles={snapshotTiles} />

        <div className="account-tabs" role="tablist" aria-label="Account">
          {ACCOUNT_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`account-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls="account-tab-panel"
              className={tab === item.id ? 'is-on' : undefined}
              onClick={() => chooseTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          id="account-tab-panel"
          key={tab}
          role="tabpanel"
          aria-labelledby={`account-tab-${tab}`}
          className="account-tab-panel"
        >
          {tab === 'go' && (
            <div className="account-go">
              <div className="account-chip-row">
                {chipLinks.map((item) => (
                  <Link key={item.to} to={item.to} className="account-chip" onClick={onLink}>
                    <Icon name={item.icon} size={16} />
                    {item.title}
                  </Link>
                ))}
              </div>
              <div className="account-link-grid">
                {gridLinks.map((item) => (
                  <Link key={item.to} to={item.to} className="account-grid-card" onClick={onLink}>
                    <Icon name={item.icon} size={20} />
                    <strong>{item.title}</strong>
                    <span>{item.meta}</span>
                  </Link>
                ))}
              </div>
              {vaccineSnap.due > 0 && birthDate ? (
                <Link to={ROUTES.vaccination} className="account-nudge" onClick={onLink}>
                  <Icon name="medical" size={20} />
                  <span>
                    <strong>{vaccineSnap.due} vaccine{vaccineSnap.due === 1 ? '' : 's'} due</strong>
                    <span className="hub-quick-link__meta">Open vaccination tracker</span>
                  </span>
                </Link>
              ) : null}
            </div>
          )}

          {tab === 'you' && (
            <section className="account-panel account-you" aria-labelledby="account-you-title">
              <div className="account-you__col">
                <div className="account-id">
                  <span className="account-id__avatar" aria-hidden="true">
                    {initialsOf(displayName || profile?.display_name, user?.email) || <Icon name="user" size={24} />}
                  </span>
                  <div className="account-id__copy">
                    <h2 id="account-you-title" className="account-panel__title">You</h2>
                    <p className="account-id__email">{user?.email}</p>
                  </div>
                </div>
                <ChangeEmail />
                <ul className="account-facts">
                  <li className={`account-fact${verified ? ' account-fact--ok' : ' account-fact--wait'}`}>
                    <Icon name={verified ? 'check' : 'envelope'} size={16} />
                    {verified ? 'Verified' : 'Not verified yet'}
                  </li>
                  {profile?.created_at ? (
                    <li className="account-fact">
                      <Icon name="calendar" size={16} />
                      Joined {formatDate(profile.created_at)}
                    </li>
                  ) : null}
                </ul>
                {!verified && (
                  <p className="account-panel__verify">
                    Verify when you can.{' '}
                    <Link to={ROUTES.verifyEmail} state={{ email: user?.email }} onClick={onLink}>
                      Enter the code from your email
                    </Link>
                    . You can use Yarn Trails in the meantime.
                  </p>
                )}
                <form className="account-you__form" onSubmit={handleSaveName}>
                  <label htmlFor="account-name" className="auth-field-label">Display name</label>
                  <div className="account-inline-form">
                    <input
                      id="account-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="account-input"
                      autoComplete="nickname"
                    />
                    <button type="submit" className="btn-primary" disabled={busy}>
                      Save
                    </button>
                  </div>
                </form>
              </div>

              <div className="account-you__col account-you__col--plan">
                <div className={`account-membership${isPremium ? ' account-membership--plus' : ''}`}>
                  <div className="account-membership__head">
                    <span className="account-membership__icon" aria-hidden="true">
                      <Icon name="sparkles" size={22} />
                    </span>
                    <div className="account-membership__copy">
                      <p className="account-membership__eyebrow">Membership</p>
                      <p className={`account-badge${isPremium || PLUS_PROMO_OPEN ? ' account-badge--premium' : ''}`}>
                        {isPremium ? label : (PLUS_PROMO_OPEN ? 'Plus' : label)}
                      </p>
                    </div>
                    <button type="button" className="btn-ghost account-refresh" onClick={handleRefreshMembership}>
                      <Icon name="refresh" size={16} />
                      <span className="account-refresh__label">Refresh</span>
                    </button>
                  </div>
                  {expiry ? (
                    <p className="account-expiry">Active until {formatDate(expiry)}</p>
                  ) : null}
                  {!isPremium && PLUS_PROMO_OPEN ? (
                    <p className="account-expiry">Open through {PLUS_PROMO_ENDS_LABEL}.</p>
                  ) : null}
                  {membership?.status === 'comp' ? (
                    <p className="account-expiry">Early access — no charge during preview</p>
                  ) : null}
                  {upiWaiting ? (
                    <p className="account-expiry">Waiting for approval.</p>
                  ) : null}
                  {!isPremium && !PLUS_PROMO_OPEN ? (
                    <p className="account-hint">
                      Plus unlocks the album, cloud firsts, and premium guides.
                    </p>
                  ) : null}
                  <Link to={ROUTES.premium} className="btn-primary account-membership__cta" onClick={onLink}>
                    {isPremium ? 'View Plus benefits' : 'Explore Plus'}
                    <Icon name="arrow-right" size={18} />
                  </Link>
                </div>

                <form className="account-you__code" onSubmit={handleRedeem}>
                  <label htmlFor="account-code" className="auth-field-label">Access code</label>
                  <div className="account-inline-form">
                    <input
                      id="account-code"
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="e.g. FOUNDING30"
                      autoCapitalize="characters"
                      autoComplete="off"
                      className="account-promo-input"
                    />
                    <button type="submit" className="btn-primary" disabled={busy}>
                      Redeem
                    </button>
                  </div>
                </form>
              </div>
            </section>
          )}

          {tab === 'more' && (
            <div className="account-more">
              <ReplyEmailsSetting />

              <section className="account-panel">
                <h2 className="account-panel__title">Privacy & data</h2>
                <p className="account-panel__meta">
                  JSON export includes profile, tracking, and vaccine records. Media paths are listed, not attached.
                </p>
                <button
                  type="button"
                  className="btn-ghost account-panel__submit account-panel__submit--block"
                  onClick={handleExport}
                  disabled={busy}
                >
                  Download my data
                </button>
                <details className="account-details">
                  <summary>Delete account</summary>
                  <p className="account-panel__meta">
                    Permanently removes your account, private photos, and voice notes. This cannot be undone.
                  </p>
                  {confirmDelete ? (
                    <div className="account-delete">
                      <button
                        type="button"
                        className="btn-primary account-delete-confirm"
                        onClick={handleDeleteAccount}
                        disabled={busy}
                      >
                        Delete permanently
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)} disabled={busy}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn-ghost account-delete-start" onClick={() => setConfirmDelete(true)}>
                      I want to delete my account
                    </button>
                  )}
                </details>
              </section>

              {(isAdmin || isStaff) && (
                <Link to={ROUTES.admin} className="btn-primary account-admin-link" onClick={onLink}>
                  Open admin center
                </Link>
              )}

              <nav className="account-legal" aria-label="Trust links">
                <Link to={ROUTES.privacy} onClick={onLink}>Privacy</Link>
                <Link to={ROUTES.medicalDisclaimer} onClick={onLink}>Medical disclaimer</Link>
                <Link to={ROUTES.cookies} onClick={onLink}>Cookies</Link>
                <Link to={ROUTES.feedback} onClick={onLink}>Feedback</Link>
              </nav>

              {confirmSignOut ? (
                <div className="account-sign-out-confirm" role="alertdialog" aria-labelledby="sign-out-title">
                  <p id="sign-out-title" className="account-sign-out-confirm__title">Sign out of {BRAND_NAME}?</p>
                  <p className="account-sign-out-confirm__text">
                    Everything stays saved to your account. Sign in again on any device to pick up where you left off.
                  </p>
                  <div className="account-sign-out-confirm__actions">
                    <button type="button" className="btn-primary" onClick={handleSignOut}>Sign out</button>
                    <button type="button" className="btn-ghost" onClick={() => setConfirmSignOut(false)}>Stay signed in</button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="account-sign-out"
                  onClick={() => { interact('tap', 'light'); setConfirmSignOut(true); }}
                >
                  <Icon name="sign-out" size={20} />
                  Sign out
                </button>
              )}
            </div>
          )}
        </div>
      </PageSection>
    </>
  );
}

function Account() {
  return (
    <RequireAuth>
      <AccountContent />
    </RequireAuth>
  );
}

export default Account;