import { AuthProvider } from './context/AuthContext';
import { CookieConsentProvider } from './context/CookieConsentContext';
import { DiyActivitiesProvider } from './context/DiyActivitiesContext';
import { DiyImagesProvider } from './context/DiyImagesContext';
import { BabyIdentityProvider } from './hooks/useBabyIdentity.jsx';

/** App-wide providers, shared by the browser (main.jsx) and the build render (entry-server.jsx). */
function AppProviders({ children }) {
  return (
    <AuthProvider>
      <BabyIdentityProvider>
        <CookieConsentProvider>
          <DiyImagesProvider>
            <DiyActivitiesProvider>
              {children}
            </DiyActivitiesProvider>
          </DiyImagesProvider>
        </CookieConsentProvider>
      </BabyIdentityProvider>
    </AuthProvider>
  );
}

export default AppProviders;
