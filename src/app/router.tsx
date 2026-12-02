import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LandingPage } from '@/pages/public/LandingPage';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';
import { AdminSuspense } from '@/app/AdminSuspense';
import { PageSuspense } from '@/app/PageSuspense';

// Lazy-load storefront & auth routes so initial landing entry stays lean
const HomePage = lazy(() =>
  import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage })),
);
const CatalogPage = lazy(() =>
  import('@/pages/public/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const ProductDetailPage = lazy(() =>
  import('@/pages/public/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);
const CategoryPage = lazy(() =>
  import('@/pages/public/CategoryPage').then((m) => ({ default: m.CategoryPage })),
);
const AboutPage = lazy(() =>
  import('@/pages/public/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('@/pages/public/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const AccountPage = lazy(() =>
  import('@/pages/public/AccountPage').then((m) => ({ default: m.AccountPage })),
);
const OfflinePage = lazy(() =>
  import('@/pages/public/OfflinePage').then((m) => ({ default: m.OfflinePage })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/public/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/public/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);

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
    element: <LandingPage />,
  },
  {
    element: <PublicLayout />,
    children: [
      {
        path: 'home',
        element: (
          <PageSuspense>
            <HomePage />
          </PageSuspense>
        ),
      },
      {
        path: 'products',
        element: (
          <PageSuspense>
            <CatalogPage />
          </PageSuspense>
        ),
      },
      {
        path: 'products/:slug',
        element: (
          <PageSuspense>
            <ProductDetailPage />
          </PageSuspense>
        ),
      },
      {
        path: 'categories/:slug',
        element: (
          <PageSuspense>
            <CategoryPage />
          </PageSuspense>
        ),
      },
      {
        path: 'about',
        element: (
          <PageSuspense>
            <AboutPage />
          </PageSuspense>
        ),
      },
      {
        path: 'contact',
        element: (
          <PageSuspense>
            <ContactPage />
          </PageSuspense>
        ),
      },
      {
        path: 'account',
        element: (
          <PageSuspense>
            <AccountPage />
          </PageSuspense>
        ),
      },
      {
        path: 'offline',
        element: (
          <PageSuspense>
            <OfflinePage />
          </PageSuspense>
        ),
      },
      {
        path: '*',
        element: (
          <PageSuspense>
            <NotFoundPage />
          </PageSuspense>
        ),
      },
    ],
  },
  {
    path: '/login',
    element: (
      <PageSuspense fullScreen>
        <LoginPage />
      </PageSuspense>
    ),
  },
  {
    path: '/register',
    element: (
      <PageSuspense fullScreen>
        <RegisterPage />
      </PageSuspense>
    ),
  },
  {
    path: '/reset-password',
    element: (
      <PageSuspense fullScreen>
        <ResetPasswordPage />
      </PageSuspense>
    ),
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
