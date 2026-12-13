import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';
import PageSection from '../components/PageSection';
import EditorialBand from '../components/EditorialBand';
import Icon from '../components/Icon';
import { interact } from '../utils/haptics';
import { PLANS, PLAN_LIMIT_ROWS, PLUS_PROMO_LINE, PLUS_PROMO_OPEN } from '../constants/premium';
import { useAuth } from '../context/AuthContext';
import UpiPayPanel from '../components/premium/UpiPayPanel';
import { membershipExpiry, membershipLabel } from '../utils/membership';
import { readLocalPremium } from '../utils/localPremium';
import { formatPremiumRateLineForRegion } from '../utils/premiumPricing';
import {
  claimUpiPayment,
  listMyUpiPayments,
  notifyUpiClaim,
  submitUpiPayment,
  upiWhatsappUrl,
  upiClaimMessage,
} from '../utils/upiCheckout';
import { ROUTES } from '../routes';
import { usePageMeta } from '../utils/pageMeta';
import { getStaticMeta } from '../seo/routes';
import { trackEvent } from '../utils/analytics';

function PlanLimits({ tier }) {
  return (
    <div className="premium-plan__limits-block">
      <h3 className="premium-plan__limits-heading">Limits</h3>
      <dl className="premium-plan__limits">
        {PLAN_LIMIT_ROWS.map((row) => {
          const cell = row[tier];
          return (
            <div key={row.id} className="premium-plan__limit">
              <dt>{row.label}</dt>
              <dd className={`premium-plan__limit-value premium-plan__limit-value--${cell.tone}`}>
                {cell.value}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function Premium() {
  usePageMeta(getStaticMeta(ROUTES.premium) || {});

  const {
    user, isPremium, membership, loading, redeemPromoCode, startLocalTrial,
  } = useAuth();

  useEffect(() => {
    trackEvent('premium_view');
  }, []);

  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState(null);
  const [promoMessage, setPromoMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);
  const [claim, setClaim] = useState(null);
  const [payNotice, setPayNotice] = useState(null);

  const plusPlan = PLANS.plus;
  const expiry = membershipExpiry(membership);
  const label = membershipLabel(membership);
  const pricing = formatPremiumRateLineForRegion('IN');

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    listMyUpiPayments()
      .then((rows) => {
        if (cancelled || rows.length === 0) return;
        const waiting = rows.find((row) => row.status === 'pending') || rows[0];
        setClaim(waiting);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);
  const isMember = isPremium && user;
  const isLocalPreview = isPremium && !user;
  const localPreviewEnds = isLocalPreview && readLocalPremium().trialEndsAt
    ? new Date(readLocalPremium().trialEndsAt).toLocaleDateString()
    : null;
  const showGuestHeroCtas = !loading && !user;

  const handleRedeem = async (e) => {
    e.preventDefault();
    if (!promoCode.trim() || !user) return;

    setBusy(true);
    setPromoError(null);
    setPromoMessage(null);
    interact('tap', 'light');

    try {
      await redeemPromoCode(promoCode.trim());
      interact('check', 'success');
      setPromoMessage('Access code applied.');
      setPromoCode('');
    } catch (err) {
      setPromoError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckout = async (sku) => {
    setCheckoutError(null);
    setPayNotice(null);
    interact('tap', 'light');
    if (!user) {
      window.location.href = `${ROUTES.signup}?next=${encodeURIComponent(ROUTES.premium)}`;
      return;
    }
    setBusy(true);
    try {
      setClaim(await claimUpiPayment(sku));
    } catch (err) {
      const detail = err?.message || 'Try again in a moment.';
      const which = sku === 'plus_monthly' ? `${pricing.monthly} a month` : 'Plus';
      setCheckoutError(`Could not start payment for ${which}. ${detail}`);
    } finally {
      setBusy(false);
    }
  };

  const handlePaid = async () => {
    if (!claim) return;
    const popup = window.open('about:blank', '_blank');
    setBusy(true);
    setCheckoutError(null);
    try {
      const submitted = await submitUpiPayment(claim.id);
      setClaim(submitted);
      if (submitted.fresh) {
        const { emailed } = await notifyUpiClaim(submitted, popup);
        if (popup && emailed) {
          setPayNotice('We emailed Yarn Trails and opened WhatsApp with this note. Send that message.');
        } else if (popup) {
          setPayNotice('WhatsApp is open with this note. Send it so we can match the payment.');
        } else if (emailed) {
          setPayNotice('We emailed Yarn Trails. Send the note on WhatsApp so we can match the payment.');
        } else {
          setPayNotice('Send the note on WhatsApp so we can match the payment.');
        }
      } else if (popup) {
        popup.close();
      }
    } catch (err) {
      popup?.close();
      setCheckoutError(err?.message || 'Could not record the payment.');
    } finally {
      setBusy(false);
    }
  };

  const copyPayText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setPayNotice(`Copied ${value}`);
    } catch {
      setPayNotice(value);
    }
  };

  const onLocalTrial = () => {
    interact('tap', 'light');
    startLocalTrial();
  };

  return (
    <div className="premium-page">
      <PageHero
        imageKey="premium"
        layout="split"
        eyebrow="Album"
        title="Turn milestones into their story"
        subtitle={PLUS_PROMO_OPEN
          ? 'Plus features are open as a promo on every account. Checkout stays here if you want Plus on the membership.'
          : 'Log photos and milestones free forever. Plus unlocks the magic — AI stories, the full flip-book, and keepsakes worth sharing.'}
        size="md"
      >
        {showGuestHeroCtas && (
          <div className="welcome-hero__actions welcome-hero__actions--premium">
            <Link
              to={ROUTES.signup}
              className="btn-primary welcome-hero__cta"
              onClick={() => interact('tap', 'light')}
            >
              {isLocalPreview ? 'Create account — save your preview' : 'Start free — Basic is forever'}
            </Link>
            {!isLocalPreview && !PLUS_PROMO_OPEN && (
              <button type="button" className="btn-ghost welcome-hero__cta premium-hero__preview" onClick={onLocalTrial}>
                Preview Plus on this phone
              </button>
            )}
          </div>
        )}
      </PageHero>

      <EditorialBand tagline="The art of early motherhood" />

      <PageSection surface="white" width="wide" className="page-body--with-mobile-nav">
        <section className="premium-pricing">
          {PLUS_PROMO_OPEN && (
            <p className="premium-plan__preview-banner" role="status">
              {PLUS_PROMO_LINE} This is a promo, not a paid membership.
            </p>
          )}
          {loading ? (
            <p className="premium-loading">Loading membership…</p>
          ) : isMember ? (
            <div className="premium-status card-accent-top">
              <h2 className="font-display">You&apos;re on Plus — {label}</h2>
              {expiry && (
                <p className="premium-status__trial">
                  Access through {new Date(expiry).toLocaleDateString()}
                </p>
              )}
              {membership?.status === 'comp' && (
                <p className="premium-status__trial">
                  Founding member — complimentary Plus during early access
                </p>
              )}
              {user && (
                <Link to={ROUTES.account} className="btn-ghost" onClick={() => interact('tap', 'light')}>
                  Manage account
                </Link>
              )}
            </div>
          ) : (
            <>
              {isLocalPreview && (
                <p className="premium-plan__preview-banner" role="status">
                  You&apos;re previewing Plus on this device
                  {localPreviewEnds ? ` through ${localPreviewEnds}` : ''}.
                  {' '}Create an account to save progress across devices.
                </p>
              )}
              <div className="premium-compare">
                <div className="premium-compare__col card-accent-top">
                  <h2 className="premium-plan__name font-display">{PLANS.basic.name}</h2>
                  <div className="premium-plan__offer">
                    <p className="premium-plan__kicker">Always free</p>
                    <p className="premium-plan__price">
                      <span className="premium-plan__amount">Free</span>
                      <span className="premium-plan__period"> forever</span>
                    </p>
                    <p className="premium-plan__savings">
                      Milestone tracking stays open. No card required.
                    </p>
                  </div>
                  <PlanLimits tier="basic" />
                  <div className="premium-plan__actions">
                    {!user && (
                      <Link
                        to={ROUTES.signup}
                        className="btn-ghost premium-plan__cta"
                        onClick={() => interact('tap', 'light')}
                      >
                        Create free account
                      </Link>
                    )}
                  </div>
                </div>

                <div className="premium-compare__col premium-compare__col--featured card-accent-top">
                  <h2 className="premium-plan__name premium-plan__name--plus font-display">{plusPlan.name}</h2>
                  <div className="premium-plan__offer">
                    <p className="premium-plan__kicker premium-plan__kicker--plus">
                      First Year Plan
                    </p>
                    <p className="premium-plan__price">
                      <span className="premium-plan__amount">{pricing.annual}</span>
                      <span className="premium-plan__period"> / year</span>
                    </p>
                    <p className="premium-plan__savings">
                      About <span className="premium-plan__savings-figure">{pricing.monthlyEquiv}</span> a month.
                      That is <span className="premium-plan__savings-figure">{pricing.savingsPct}% less</span> than
                      paying <span className="premium-plan__savings-figure">{pricing.monthly}</span> every month.
                    </p>
                  </div>
                  <PlanLimits tier="plus" />
                  <div className="premium-plan__actions">
                  {claim && (
                    <UpiPayPanel
                      claim={claim}
                      busy={busy}
                      notice={payNotice}
                      whatsappHref={upiWhatsappUrl(upiClaimMessage({
                        amountInr: claim.amountInr,
                        note: claim.note,
                        sku: claim.sku,
                        email: user?.email,
                      }))}
                      onPaid={handlePaid}
                      onCopy={copyPayText}
                    />
                  )}
                  {checkoutError && <p className="auth-error" role="alert" data-checkout-error="">{checkoutError}</p>}
                  <button
                    type="button"
                    className="btn-primary premium-plan__cta"
                    disabled={busy}
                    onClick={() => handleCheckout('plus_annual')}
                  >
                    Get First Year Plan
                  </button>
                  <div className="premium-plan__checkout-alts" aria-label="Other ways to get Plus">
                    <button
                      type="button"
                      className="premium-plan__alt-btn premium-plan__alt-btn--monthly"
                      disabled={busy}
                      onClick={() => handleCheckout('plus_monthly')}
                    >
                      {`${pricing.monthly}/mo — no trial`}
                    </button>
                    <button
                      type="button"
                      className="premium-plan__alt-btn premium-plan__alt-btn--bundle"
                      disabled={busy}
                      onClick={() => handleCheckout('first_year_bundle')}
                    >
                      {`Bundle + linen hardcover — ${pricing.bundle}`}
                    </button>
                    <button
                      type="button"
                      className="premium-plan__alt-btn premium-plan__alt-btn--gift"
                      disabled={busy}
                      onClick={() => handleCheckout('gift_subscription')}
                    >
                      {`Gift a first year — ${pricing.gift}`}
                    </button>
                  </div>

                  {user && (
                    <>
                      <form className="premium-promo-form" onSubmit={handleRedeem}>
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          placeholder="Access or gift code"
                          aria-label="Access code"
                          className="premium-promo-input"
                        />
                        <button type="submit" className="btn-primary" disabled={busy}>
                          Redeem
                        </button>
                      </form>
                      {promoMessage && <p className="premium-promo-success" role="status">{promoMessage}</p>}
                      {promoError && <p className="auth-error" role="alert">{promoError}</p>}
                    </>
                  )}

                  {!user && (
                    <>
                      {!PLUS_PROMO_OPEN && (
                        <button
                          type="button"
                          className="btn-ghost premium-plan__local premium-plan__local--prominent"
                          onClick={onLocalTrial}
                        >
                          Preview Plus without an account
                        </button>
                      )}
                      <p className="premium-plan__note">
                        {PLUS_PROMO_OPEN
                          ? 'Plus features are already open as a promo. Sign in to keep them on this account. '
                          : '7-day trial on annual only — offered after your first AI story. '}
                        <Link to={ROUTES.login}>Sign in</Link>.
                      </p>
                    </>
                  )}
                  </div>
                </div>
              </div>
              <p className="premium-trial-note">
                <Icon name="sparkles" size={18} />
                {PLUS_PROMO_OPEN
                  ? 'Plus features are open as a promo. Paid Plus is still here if you want the membership on this account.'
                  : 'Generate one full AI story free — then unlock Plus when the moment lands.'}
              </p>
            </>
          )}

          <p className="premium-back">
            <Link to={ROUTES.home} onClick={() => interact('tap', 'light')}>
              ← Back to Today
            </Link>
          </p>
        </section>
      </PageSection>
    </div>
  );
}

export default Premium;
