import { lazy, Suspense, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Header from './components/Header';
import ClayBackdrop from './components/ClayBackdrop';
import { useTiltArea } from './hooks/useTilt';
import Footer from './components/Footer';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import Analytics from './components/Analytics';
import CookieConsentBanner from './components/CookieConsentBanner';
import SaveStatusToast from './components/SaveStatusToast';
import ScrollManager from './components/ScrollManager';
import RouteErrorBoundary from './components/RouteErrorBoundary';
import { JourneyProvider } from './journey/JourneyContext';
import { useJourney } from './journey/useJourney';
import { useFirstMoments } from './hooks/useFirstMoments';
import { useBabyIdentity } from './hooks/useBabyIdentity';
import { useMilestoneChecks } from './hooks/useMilestoneChecks';
import { useShoppingChecks } from './hooks/useShoppingChecks';
import { useVaccination } from './hooks/useVaccination';
import { interact } from './utils/haptics';
import { monthFromBirthDate, weekInMonth } from './utils/birthDate';
import { ROUTES, footerMode, isCommunityTab } from './routes';

// Pages load when first visited, so the first download carries only Today.
// Plan item P1-1. Home and NotFound stay in the main bundle.
const Baby = lazy(() => import('./pages/Baby'));
const Essentials = lazy(() => import('./pages/Essentials'));
const Pricing = lazy(() => import('./pages/Pricing'));
const MonthDetail = lazy(() => import('./pages/MonthDetail'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Milestones = lazy(() => import('./pages/Milestones'));
const Sources = lazy(() => import('./pages/Sources'));
const Shopping = lazy(() => import('./pages/Shopping'));
const Vaccination = lazy(() => import('./pages/Vaccination'));
const Travel = lazy(() => import('./pages/Travel'));
const MomCare = lazy(() => import('./pages/MomCare'));
const Community = lazy(() => import('./pages/Community'));
const CommunityPost = lazy(() => import('./pages/CommunityPost'));
const Guides = lazy(() => import('./pages/Guides'));
const GuideArticle = lazy(() => import('./pages/GuideArticle'));
const Faq = lazy(() => import('./pages/Faq'));
const StaticPage = lazy(() => import('./pages/StaticPage'));
const Login = lazy(() => import('./pages/Login'));
const PasswordReset = lazy(() => import('./pages/PasswordReset'));
const SignUp = lazy(() => import('./pages/SignUp'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Account = lazy(() => import('./pages/Account'));
const Contact = lazy(() => import('./pages/Contact'));
const Feedback = lazy(() => import('./pages/Feedback'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminInsights = lazy(() => import('./pages/admin/AdminInsights'));
const AdminInbox = lazy(() => import('./pages/admin/AdminInbox'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminUserDetail = lazy(() => import('./pages/admin/AdminUserDetail'));
const AdminPromos = lazy(() => import('./pages/admin/AdminPromos'));
const AdminBilling = lazy(() => import('./pages/admin/AdminBilling'));
const AdminShop = lazy(() => import('./pages/admin/AdminShop'));
const AdminDiyImages = lazy(() => import('./pages/admin/AdminDiyImages'));
const AdminGuides = lazy(() => import('./pages/admin/AdminGuides'));
const AdminDiyImageEdit = lazy(() => import('./pages/admin/AdminDiyImageEdit'));
const AdminNewsletter = lazy(() => import('./pages/admin/AdminNewsletter'));
const AdminCommunity = lazy(() => import('./pages/admin/AdminCommunity'));
const AdminCommunityPost = lazy(() => import('./pages/admin/AdminCommunityPost'));
const NewsletterUnsubscribe = lazy(() => import('./pages/NewsletterUnsubscribe'));
const BabyBook = lazy(() => import('./pages/BabyBook'));
const BookIdeaMade = lazy(() => import('./pages/BookIdeaMade'));
const VoiceInvite = lazy(() => import('./pages/VoiceInvite'));
const MilestoneCardsTool = lazy(() => import('./pages/MilestoneCardsTool'));
const StoryPreview = lazy(() => import('./pages/StoryPreview'));

// Once the first page has settled, fetch the main pages' code in idle time, so
// moving between tabs is instant instead of showing the old page while the new
// one downloads (plan P1-5).
const PREFETCH_PAGES = [
  () => import('./pages/Baby'),
  () => import('./pages/MonthDetail'),
  () => import('./pages/Vaccination'),
  () => import('./pages/BabyBook'),
  () => import('./pages/Milestones'),
  () => import('./pages/Guides'),
  () => import('./pages/GuideArticle'),
  () => import('./pages/MomCare'),
];
if (typeof window !== 'undefined') {
  const prefetch = () => {
    const connection = navigator.connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    PREFETCH_PAGES.forEach((load, i) => setTimeout(() => load().catch(() => {}), i * 300));
  };
  const whenIdle = () => (window.requestIdleCallback ? window.requestIdleCallback(prefetch, { timeout: 8000 }) : setTimeout(prefetch, 3000));
  if (document.readyState === 'complete') setTimeout(whenIdle, 2500);
  else window.addEventListener('load', () => setTimeout(whenIdle, 2500), { once: true });
}

// Floating extras load after the page: neither is needed for first paint.
const InstallPrompt = lazy(() => import('./components/book/InstallPrompt'));
const AssistantPanel = lazy(() => import('./components/AssistantPanel'));
// The Album journey's bar and thread load only while someone is walking it.
const JourneyLayer = lazy(() => import('./components/journey/JourneyLayer'));

function JourneyMount() {
  const journey = useJourney();
  if (!journey?.walking) return null;
  return (
    <Suspense fallback={null}>
      <JourneyLayer />
    </Suspense>
  );
}

const PageTurnPlayground = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/PageTurnPlayground.jsx'))
  : null;

function MonthDetailRoute({ checkedItems, toggleCheck, getCurrentWeek }) {
  const { month: monthParam } = useParams();
  const navigate = useNavigate();
  const month = Number(monthParam);

  if (!Number.isInteger(month) || month < 1 || month > 36) {
    return <NotFound />;
  }

  return (
    <MonthDetail
      month={month}
      checkedItems={checkedItems}
      toggleCheck={toggleCheck}
      onBack={() => navigate(ROUTES.baby)}
      onNavigate={(m) => navigate(ROUTES.month(m))}
      currentWeek={getCurrentWeek()}
    />
  );
}

/** Shown for the moment a page's code is loading. Holds the space so the footer doesn't jump. */
function RouteLoading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <p className="route-loading__mark">Yarn Trails</p>
      <p className="route-loading__text">Opening Yarn Trails…</p>
    </div>
  );
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { passwordRecovery } = useAuth();
  // A password-reset link may land on any page (Supabase falls back to the site's
  // home when the address it was given is not on its list): go to "choose a new password".
  useEffect(() => {
    if (passwordRecovery && location.pathname !== ROUTES.resetPassword && location.pathname !== ROUTES.forgotPassword) {
      navigate(ROUTES.resetPassword, { replace: true });
    }
  }, [passwordRecovery, location.pathname, navigate]);

  const { birthDate, setBirthDate, babyName, babyProfileId } = useBabyIdentity();
  const { checkedItems, toggleCheck } = useMilestoneChecks(babyProfileId);
  const { checkedItems: shoppingCheckedItems, toggleCheck: toggleShoppingCheck } = useShoppingChecks(babyProfileId);
  const {
    scheduleType: vaccineScheduleType,
    setScheduleType: setVaccineScheduleType,
    vaccineRecords,
    setVaccineRecords,
    customVaccines,
    setCustomVaccines,
    reminderDays: vaccineReminderDays,
    setReminderDays: setVaccineReminderDays,
  } = useVaccination(babyProfileId);

  const {
    firstMoments,
    saveMedia: saveFirstMedia,
    updateNote: updateFirstNote,
    removeMedia: removeFirstMedia,
  } = useFirstMoments(babyProfileId);

  const handleFirstMediaSelect = useCallback(async (firstId, file) => {
    await saveFirstMedia(firstId, file);
    interact('check', 'success');
  }, [saveFirstMedia]);

  const firstMomentsProps = {
    firstMoments,
    onFirstMediaSelect: handleFirstMediaSelect,
    onFirstNoteSave: updateFirstNote,
    onFirstRemove: removeFirstMedia,
  };

  // One month rule for every page: completed months, 1 to 36 (utils/birthDate.js).
  const getCurrentMonth = () => monthFromBirthDate(birthDate);
  const getCurrentWeek = () => weekInMonth(birthDate);

  const handleSelectMonth = useCallback((month) => {
    navigate(ROUTES.month(month));
  }, [navigate]);

  // Cards marked data-tilt lean toward a mouse, on every page.
  const mainRef = useRef(null);
  useTiltArea(mainRef);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isBabyBookRoute = location.pathname.startsWith('/baby/book') || location.pathname.startsWith('/book/voice-invite');
  const footer = footerMode(location.pathname);
  const showAssistant =
    !isAdminRoute
    && !isBabyBookRoute
    && (
      location.pathname === ROUTES.home
      || location.pathname.startsWith('/month/')
      || location.pathname === ROUTES.baby
      || location.pathname === ROUTES.travel
    );

  return (
    <JourneyProvider>
    <div className={`app${isAdminRoute ? ' app--admin' : ''}${isBabyBookRoute ? ' app--baby-book' : ''}`}>
      <Analytics />
      {!isAdminRoute ? <CookieConsentBanner /> : null}
      <ScrollManager />
      {/* The book keeps the global header and phone tab bar (plan P1-2); only the footer steps aside. */}
      {!isAdminRoute && <Header />}
      {!isAdminRoute && <ClayBackdrop />}
      <main ref={mainRef} className={`app-main${isAdminRoute ? ' app-main--admin' : ''}`}>
        <RouteErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<RouteLoading />}>
        <Routes>
        <Route
          path={ROUTES.home}
          element={(
            <Home
              birthDate={birthDate}
              setBirthDate={setBirthDate}
              currentMonth={getCurrentMonth()}
              currentWeek={getCurrentWeek()}
              checkedItems={checkedItems}
              toggleCheck={toggleCheck}
              onSelectMonth={handleSelectMonth}
              vaccineScheduleType={vaccineScheduleType}
              vaccineRecords={vaccineRecords}
              customVaccines={customVaccines}
            />
          )}
        />
        <Route
          path={ROUTES.baby}
          element={(
            <Baby
              birthDate={birthDate}
              currentMonth={getCurrentMonth()}
              checkedItems={checkedItems}
              toggleCheck={toggleCheck}
              onSelectMonth={handleSelectMonth}
              {...firstMomentsProps}
            />
          )}
        />
        <Route
          path={ROUTES.essentials}
          element={<Essentials />}
        />
        <Route path="/baby/book/ideas/made/:id" element={<BookIdeaMade />} />
        <Route
          path="/baby/book/:tab?"
          element={(
            <BabyBook
              birthDate={birthDate}
              currentMonth={getCurrentMonth()}
              firstMoments={firstMoments}
              babyName={babyName}
            />
          )}
        />
        <Route path={ROUTES.premium} element={<Pricing />} />
        <Route path={ROUTES.premiumLegacy} element={<Navigate to={ROUTES.premium} replace />} />
        <Route path="/book/voice-invite/:token" element={<VoiceInvite />} />
        <Route
          path="/month/:month"
          element={(
            <MonthDetailRoute
              checkedItems={checkedItems}
              toggleCheck={toggleCheck}
              getCurrentWeek={getCurrentWeek}
            />
          )}
        />
        <Route
          path={ROUTES.shopping}
          element={(
            <Shopping
              checkedItems={shoppingCheckedItems}
              toggleCheck={toggleShoppingCheck}
              currentMonth={getCurrentMonth()}
            />
          )}
        />
        <Route
          path={ROUTES.vaccination}
          element={(
            <Vaccination
              birthDate={birthDate}
              currentMonth={getCurrentMonth()}
              scheduleType={vaccineScheduleType}
              onScheduleTypeChange={setVaccineScheduleType}
              vaccineRecords={vaccineRecords}
              setVaccineRecords={setVaccineRecords}
              customVaccines={customVaccines}
              setCustomVaccines={setCustomVaccines}
              reminderDays={vaccineReminderDays}
              setReminderDays={setVaccineReminderDays}
            />
          )}
        />
        <Route
          path={ROUTES.travel}
          element={<Travel currentMonth={getCurrentMonth()} />}
        />
        <Route
          path={ROUTES.momCare}
          element={(
            <MomCare birthDate={birthDate} />
          )}
        />
        <Route path={ROUTES.community} element={<Navigate to={ROUTES.communityTab('feed')} replace />} />
        <Route path="/community/feed/:itemId" element={<CommunityPost />} />
        <Route
          path="/community/:tab/:itemId"
          element={(
            <CommunityTabRoute currentMonth={getCurrentMonth()} />
          )}
        />
        <Route
          path="/community/:tab"
          element={(
            <CommunityTabRoute currentMonth={getCurrentMonth()} />
          )}
        />
        <Route
          path={ROUTES.progress}
          element={(
            <Dashboard
              checkedItems={checkedItems}
              onSelectMonth={handleSelectMonth}
            />
          )}
        />
        <Route
          path={ROUTES.milestones}
          element={<Milestones currentMonth={getCurrentMonth()} />}
        />
        <Route path={ROUTES.sources} element={<Sources />} />

        <Route path={ROUTES.guides} element={<Guides />} />
        <Route path="/guides/:slug" element={<GuideArticle />} />
        <Route path={ROUTES.milestoneCardsTool} element={<MilestoneCardsTool />} />
        {import.meta.env.DEV && PageTurnPlayground ? (
          <Route
            path={ROUTES.devPageTurnPlayground}
            element={(
              <Suspense fallback={<p style={{ padding: '1rem' }}>Loading QA playground…</p>}>
                <PageTurnPlayground />
              </Suspense>
            )}
          />
        ) : null}
        <Route path="/story/preview/:token" element={<StoryPreview />} />
        <Route path={ROUTES.faq} element={<Faq />} />

        <Route path={ROUTES.about} element={<StaticPage pageKey="about" />} />
        <Route path={ROUTES.contact} element={<Contact />} />
        <Route path={ROUTES.feedback} element={<Feedback />} />
        <Route path={ROUTES.newsletterUnsubscribe} element={<NewsletterUnsubscribe />} />
        <Route path={ROUTES.editorialPolicy} element={<StaticPage pageKey="editorialPolicy" />} />
        <Route path={ROUTES.reviewers} element={<StaticPage pageKey="reviewers" />} />
        <Route path={ROUTES.privacy} element={<StaticPage pageKey="privacy" />} />
        <Route path={ROUTES.terms} element={<StaticPage pageKey="terms" />} />
        <Route path={ROUTES.cookies} element={<StaticPage pageKey="cookies" />} />
        <Route path={ROUTES.medicalDisclaimer} element={<StaticPage pageKey="medicalDisclaimer" />} />
        <Route path={ROUTES.accessibility} element={<StaticPage pageKey="accessibility" />} />

        <Route path={ROUTES.login} element={<Login />} />
        <Route path={ROUTES.forgotPassword} element={<PasswordReset />} />
        <Route path={ROUTES.resetPassword} element={<PasswordReset />} />
        <Route path={ROUTES.signup} element={<SignUp />} />
        <Route path={ROUTES.verifyEmail} element={<VerifyEmail />} />
        <Route path={ROUTES.account} element={<Account />} />

        <Route path={ROUTES.admin} element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="insights" element={<AdminInsights />} />
          <Route path="inbox" element={<AdminInbox />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:userId" element={<AdminUserDetail />} />
          <Route path="promos" element={<AdminPromos />} />
          <Route path="shop" element={<AdminShop />} />
          <Route path="billing" element={<AdminBilling />} />
          <Route path="diy" element={<AdminDiyImages />} />
          <Route path="diy/:activityId" element={<AdminDiyImageEdit />} />
          <Route path="guides" element={<AdminGuides />} />
          <Route path="newsletter" element={<AdminNewsletter />} />
          <Route path="community" element={<AdminCommunity />} />
          <Route path="community/posts/:postId" element={<AdminCommunityPost />} />
        </Route>

        <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </RouteErrorBoundary>
      </main>
      {footer !== 'none' && <Footer mode={footer} />}
      {!isAdminRoute && (
        <Suspense fallback={null}>
          <InstallPrompt />
        </Suspense>
      )}
      <SaveStatusToast />
      {showAssistant && (
        <Suspense fallback={null}>
          <AssistantPanel
            currentMonth={getCurrentMonth()}
            selectedMonth={
              location.pathname.startsWith('/month/')
                ? Number(location.pathname.split('/')[2])
                : null
            }
          />
        </Suspense>
      )}
      {!isAdminRoute && <JourneyMount />}
    </div>
    </JourneyProvider>
  );
}

function CommunityTabRoute({ currentMonth }) {
  const { tab, itemId } = useParams();
  if (!isCommunityTab(tab)) {
    return <Navigate to={ROUTES.communityTab('feed')} replace />;
  }
  if (tab === 'create' && itemId) {
    return <Navigate to={ROUTES.communityTab('create')} replace />;
  }
  return <Community currentMonth={currentMonth} tab={tab} itemId={itemId} />;
}

export default App;
