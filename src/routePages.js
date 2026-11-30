/**
 * Every page except Today and NotFound, loaded when first visited (plan P1-1),
 * and loadable ahead of time (plan P1-13): the build renders each public page's
 * HTML, and the browser loads the current page's code before its first render so
 * that render matches the HTML exactly.
 */
import { lazyPage } from './utils/lazyPage';

export const Baby = lazyPage(() => import('./pages/Baby'));
export const Essentials = lazyPage(() => import('./pages/Essentials'));
export const Premium = lazyPage(() => import('./pages/Premium'));
export const MonthDetail = lazyPage(() => import('./pages/MonthDetail'));
export const Dashboard = lazyPage(() => import('./pages/Dashboard'));
export const Milestones = lazyPage(() => import('./pages/Milestones'));
export const Sources = lazyPage(() => import('./pages/Sources'));
export const Shopping = lazyPage(() => import('./pages/Shopping'));
export const Vaccination = lazyPage(() => import('./pages/Vaccination'));
export const Travel = lazyPage(() => import('./pages/Travel'));
export const MomCare = lazyPage(() => import('./pages/MomCare'));
export const Community = lazyPage(() => import('./pages/Community'));
export const Guides = lazyPage(() => import('./pages/Guides'));
export const GuideArticle = lazyPage(() => import('./pages/GuideArticle'));
export const Faq = lazyPage(() => import('./pages/Faq'));
export const StaticPage = lazyPage(() => import('./pages/StaticPage'));
export const Login = lazyPage(() => import('./pages/Login'));
export const SignUp = lazyPage(() => import('./pages/SignUp'));
export const VerifyEmail = lazyPage(() => import('./pages/VerifyEmail'));
export const Account = lazyPage(() => import('./pages/Account'));
export const Contact = lazyPage(() => import('./pages/Contact'));
export const Feedback = lazyPage(() => import('./pages/Feedback'));
export const AdminLayout = lazyPage(() => import('./pages/admin/AdminLayout'));
export const AdminOverview = lazyPage(() => import('./pages/admin/AdminOverview'));
export const AdminInsights = lazyPage(() => import('./pages/admin/AdminInsights'));
export const AdminInbox = lazyPage(() => import('./pages/admin/AdminInbox'));
export const AdminUsers = lazyPage(() => import('./pages/admin/AdminUsers'));
export const AdminUserDetail = lazyPage(() => import('./pages/admin/AdminUserDetail'));
export const AdminPromos = lazyPage(() => import('./pages/admin/AdminPromos'));
export const AdminBilling = lazyPage(() => import('./pages/admin/AdminBilling'));
export const AdminDiyImages = lazyPage(() => import('./pages/admin/AdminDiyImages'));
export const AdminGuides = lazyPage(() => import('./pages/admin/AdminGuides'));
export const AdminDiyImageEdit = lazyPage(() => import('./pages/admin/AdminDiyImageEdit'));
export const AdminNewsletter = lazyPage(() => import('./pages/admin/AdminNewsletter'));
export const AdminCommunity = lazyPage(() => import('./pages/admin/AdminCommunity'));
export const AdminCommunityPost = lazyPage(() => import('./pages/admin/AdminCommunityPost'));
export const NewsletterUnsubscribe = lazyPage(() => import('./pages/NewsletterUnsubscribe'));
export const BabyBook = lazyPage(() => import('./pages/BabyBook'));
export const VoiceInvite = lazyPage(() => import('./pages/VoiceInvite'));
export const MilestoneCardsTool = lazyPage(() => import('./pages/MilestoneCardsTool'));
export const StoryPreview = lazyPage(() => import('./pages/StoryPreview'));

/** URL → page, for loading the right code before the first render. */
const ROUTE_PAGES = [
  [/^\/baby\/book(\/|$)/, BabyBook],
  [/^\/baby$/, Baby],
  [/^\/month\/\d+$/, MonthDetail],
  [/^\/milestones$/, Milestones],
  [/^\/essentials$/, Essentials],
  [/^\/premium$/, Premium],
  [/^\/progress$/, Dashboard],
  [/^\/sources$/, Sources],
  [/^\/shopping$/, Shopping],
  [/^\/vaccination$/, Vaccination],
  [/^\/travel$/, Travel],
  [/^\/mom-care$/, MomCare],
  [/^\/community\//, Community],
  [/^\/guides$/, Guides],
  [/^\/guides\/.+/, GuideArticle],
  [/^\/faq$/, Faq],
  [/^\/(about|editorial-policy|medical-reviewers|privacy|terms|cookies|medical-disclaimer|accessibility)$/, StaticPage],
  [/^\/login$/, Login],
  [/^\/signup$/, SignUp],
  [/^\/verify-email$/, VerifyEmail],
  [/^\/account$/, Account],
  [/^\/contact$/, Contact],
  [/^\/feedback$/, Feedback],
  [/^\/newsletter\/unsubscribe$/, NewsletterUnsubscribe],
  [/^\/tools\/milestone-cards$/, MilestoneCardsTool],
  [/^\/book\/voice-invite\//, VoiceInvite],
  [/^\/story\/preview\//, StoryPreview],
];

/** Load the code for the page at `pathname` (no-op for Today and unknown URLs). */
export function preloadRoute(pathname) {
  const page = ROUTE_PAGES.find(([re]) => re.test(pathname))?.[1];
  return page ? page.preload().catch(() => null) : Promise.resolve(null);
}
