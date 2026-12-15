import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '../utils/pageMeta';
import { resolveBabyDisplayName } from '../utils/babyName';
import { useAuth } from '../context/AuthContext';
import { getBookChapter } from '../data/bookChapters';
import { resolveBookStoryMonth } from '../utils/bookStoryMonth';
import { BABY_BOOK_META } from '../seo/routes';
import { ROUTES } from '../routes';
import BabyBookShell from '../components/book/BabyBookShell';

const VALID_TABS = ['home', 'stories', 'ideas', 'book', 'family'];

/** Each screen of the book has its own title, so history and tabs say where you are. */
const SCREEN_TITLES = {
  ideas: 'Special pages · Album',
  book: 'Flipbook · Album',
  family: 'Family · Album',
};

function screenTitle(tab, month) {
  if (tab === 'stories') return `Month ${month}: ${getBookChapter(month).title} · Album`;
  return SCREEN_TITLES[tab] || BABY_BOOK_META.screenTitle;
}

function BabyBook({ birthDate, currentMonth, firstMoments, babyName: babyNameProp }) {
  const { tab } = useParams();
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const activeTab = tab || 'home';
  const babyName = resolveBabyDisplayName(babyNameProp, profile?.display_name);

  // The same month the shell shows: the one in the address, else the baby's own.
  const month = resolveBookStoryMonth(searchParams.get('month'), currentMonth || 6);

  // The front page (/baby/book) says what the Album is and is listed in search.
  // The screens inside it are a parent's own book, and are not.
  const frontPage = !tab;
  usePageMeta({
    title: frontPage ? BABY_BOOK_META.title : screenTitle(activeTab, month),
    description: BABY_BOOK_META.description,
    path: activeTab === 'home' ? ROUTES.babyBook : undefined,
    robots: frontPage ? undefined : BABY_BOOK_META.robots,
  });

  if (tab && !VALID_TABS.includes(tab)) {
    return <Navigate to="/baby/book/home" replace />;
  }

  return (
    <BabyBookShell
      activeTab={activeTab}
      birthDate={birthDate}
      babyName={babyName}
      currentMonth={currentMonth}
      firstMoments={firstMoments}
    />
  );
}

export default BabyBook;
