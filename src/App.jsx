import { lazy, Suspense, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Baby from './pages/Baby';
import Essentials from './pages/Essentials';
import Premium from './pages/Premium';
import MonthDetail from './pages/MonthDetail';
import Dashboard from './pages/Dashboard';
import Sources from './pages/Sources';
import Shopping from './pages/Shopping';
import Vaccination from './pages/Vaccination';
import Travel from './pages/Travel';
import MomCare from './pages/MomCare';
import Community from './pages/Community';
import Guides from './pages/Guides';
import GuideArticle from './pages/GuideArticle';
import Faq from './pages/Faq';
import StaticPage from './pages/StaticPage';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import VerifyEmail from './pages/VerifyEmail';
import Account from './pages/Account';
import Contact from './pages/Contact';
import Feedback from './pages/Feedback';
import AdminLayout from './pages/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminInsights from './pages/admin/AdminInsights';
import AdminInbox from './pages/admin/AdminInbox';
import AdminUsers from './pages/admin/AdminUsers';
import AdminUserDetail from './pages/admin/AdminUserDetail';
import AdminPromos from './pages/admin/AdminPromos';
import AdminBilling from './pages/admin/AdminBilling';
import AdminDiyImages from './pages/admin/AdminDiyImages';
import AdminGuides from './pages/admin/AdminGuides';
import AdminDiyImageEdit from './pages/admin/AdminDiyImageEdit';
import AdminNewsletter from './pages/admin/AdminNewsletter';
import AdminCommunity from './pages/admin/AdminCommunity';
import AdminCommunityPost from './pages/admin/AdminCommunityPost';
import NewsletterUnsubscribe from './pages/NewsletterUnsubscribe';
import NotFound from './pages/NotFound';
import BabyBook from './pages/BabyBook';
import VoiceInvite from './pages/VoiceInvite';
import MilestoneCardsTool from './pages/MilestoneCardsTool';
import StoryPreview from './pages/StoryPreview';
import InstallPrompt from './components/book/InstallPrompt';
import AssistantPanel from './components/AssistantPanel';
import Analytics from './components/Analytics';
import CookieConsentBanner from './components/CookieConsentBanner';
import SaveStatusToast from './components/SaveStatusToast';
import { useFirstMoments } from './hooks/useFirstMoments';
import { useBabyIdentity } from './hooks/useBabyIdentity';
import { useMilestoneChecks } from './hooks/useMilestoneChecks';
import { useShoppingChecks } from './hooks/useShoppingChecks';
import { useVaccination } from './hooks/useVaccination';
import { interact } from './utils/haptics';
import { ROUTES, isCommunityTab } from './routes';

const PageTurnPlayground = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/PageTurnPlayground.jsx'))
  : null;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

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

function App() {
  const location = useLocation();
  const navigate = useNavigate();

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

  const getCurrentMonth = () => {
    if (!birthDate) return null;
    const birth = new Date(birthDate);
    const now = new Date();
    const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
    const days = now.getDate() - birth.getDate();
    const adjusted = days < 0 ? months - 1 : months;
    return Math.max(1, Math.min(36, adjusted + 1));
  };

  const getCurrentWeek = () => {
    if (!birthDate) return null;
    const birth = new Date(birthDate);
    const now = new Date();
    const diffDays = Math.floor((now - birth) / (1000 * 60 * 60 * 24));
    const currentMonth = getCurrentMonth();
    if (!currentMonth) return null;
    const daysIntoMonth = diffDays - ((currentMonth - 1) * 30);
    return Math.max(1, Math.min(4, Math.ceil(daysIntoMonth / 7)));
  };

  const handleSelectMonth = useCallback((month) => {
    navigate(ROUTES.month(month));
  }, [navigate]);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isBabyBookRoute = location.pathname.startsWith('/baby/book') || location.pathname.startsWith('/book/voice-invite');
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
    <div className={`app${isAdminRoute ? ' app--admin' : ''}${isBabyBookRoute ? ' app--baby-book' : ''}`}>
      <Analytics />
      {!isAdminRoute ? <CookieConsentBanner /> : null}
      <ScrollToTop />
      {!isAdminRoute && !isBabyBookRoute && <Header />}
      <main className={`app-main${isAdminRoute ? ' app-main--admin' : ''}`}>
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
        <Route path={ROUTES.premium} element={<Premium />} />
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
      </main>
      {!isAdminRoute && !isBabyBookRoute && <Footer />}
      {!isAdminRoute && <InstallPrompt />}
      <SaveStatusToast />
      {showAssistant && (
        <AssistantPanel
          currentMonth={getCurrentMonth()}
          selectedMonth={
            location.pathname.startsWith('/month/')
              ? Number(location.pathname.split('/')[2])
              : null
          }
        />
      )}
    </div>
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
