import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { CatalogPage } from '@/pages/public/CatalogPage';
import { ProductDetailPage } from '@/pages/public/ProductDetailPage';
import { CategoryPage } from '@/pages/public/CategoryPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { OfflinePage } from '@/pages/public/OfflinePage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ResetPasswordPage } from '@/pages/public/ResetPasswordPage';
import { AccountPage } from '@/pages/public/AccountPage';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';
import { AdminSuspense } from '@/app/AdminSuspense';

// Lazy-load admin bundle so public storefront stays fast and lightweight (NFR-PERF-01)
const AdminLayout = lazy(() =>
  import('@/components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
);
const AdminProductFormPage = lazy(() =>
  import('@/pages/admin/AdminProductFormPage').then((m) => ({ default: m.AdminProductFormPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', element: <CatalogPage /> },
      { path: 'products/:slug', element: <ProductDetailPage /> },
      { path: 'categories/:slug', element: <CategoryPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: 'offline', element: <OfflinePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    path: '/admin/login',
    element: (
      <AdminSuspense>
        <AdminLoginPage />
      </AdminSuspense>
    ),
  },
  {
    path: '/admin',
    element: <ProtectedAdminRoute />,
    children: [
      {
        element: (
          <AdminSuspense>
            <AdminLayout />
          </AdminSuspense>
        ),
        children: [
          {
            index: true,
            element: (
              <AdminSuspense>
                <AdminDashboardPage />
              </AdminSuspense>
            ),
          },
          {
            path: 'products',
            element: (
              <AdminSuspense>
                <AdminProductsPage />
              </AdminSuspense>
            ),
          },
          {
            path: 'products/new',
            element: (
              <AdminSuspense>
                <AdminProductFormPage />
              </AdminSuspense>
            ),
          },
          {
            path: 'products/:id/edit',
            element: (
              <AdminSuspense>
                <AdminProductFormPage />
              </AdminSuspense>
            ),
          },
          {
            path: 'categories',
            element: (
              <AdminSuspense>
                <AdminCategoriesPage />
              </AdminSuspense>
            ),
          },
          {
            path: 'settings',
            element: (
              <AdminSuspense>
                <AdminSettingsPage />
              </AdminSuspense>
            ),
          },
        ],
      },
    ],
  },
]);
