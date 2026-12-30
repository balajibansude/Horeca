import { Navigate, Route, Routes } from 'react-router-dom'
import PublicLayout from './components/PublicLayout.jsx'
import { EnquiryProvider } from './components/public/EnquiryDialog.jsx'
import { SiteContentProvider } from './lib/siteContent.jsx'
import HomePage from './pages/HomePage.jsx'
import PrivacyPage from './pages/PrivacyPage.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx'
import CategoriesPage from './pages/admin/CategoriesPage.jsx'
import ContentPage from './pages/admin/ContentPage.jsx'
import EnquiriesPage from './pages/admin/EnquiriesPage.jsx'
import IndustriesPage from './pages/admin/IndustriesPage.jsx'
import OverviewPage from './pages/admin/OverviewPage.jsx'
import ProductsPage from './pages/admin/ProductsPage.jsx'
import SettingsPage from './pages/admin/SettingsPage.jsx'

function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[640px] flex-col items-start justify-center px-6 py-20">
      <p className="text-[13px] font-semibold tracking-[0.16em] text-brand-red uppercase">404</p>
      <h1 className="mt-3 text-[32px] font-bold text-charcoal">Page not found</h1>
      <p className="mt-3 text-[16px] text-[#4A4D54]">The page you are looking for does not exist.</p>
      <a href="/" className="mt-6 font-semibold text-brand-red underline underline-offset-4">Return to the home page</a>
    </main>
  )
}

export default function App() {
  return (
    <SiteContentProvider>
      <EnquiryProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="privacy-policy" element={<PrivacyPage />} />
          </Route>

          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="admin/dashboard" element={<AdminLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="industries" element={<IndustriesPage />} />
            <Route path="enquiries" element={<EnquiriesPage />} />
            <Route path="content" element={<ContentPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </EnquiryProvider>
    </SiteContentProvider>
  )
}
