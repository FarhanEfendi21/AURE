import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { router } from '@/app/router';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import '@/styles/index.css';

// eslint-disable-next-line react-refresh/only-export-components
function AppSplash() {
  const { data: settings } = useStoreSettings();
  const storeName = settings?.store_name || DEFAULT_STORE_SETTINGS.store_name;
  const tagline = settings?.short_description || DEFAULT_STORE_SETTINGS.short_description;
  return <SplashScreen storeName={storeName} tagline={tagline} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <AppSplash />
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
