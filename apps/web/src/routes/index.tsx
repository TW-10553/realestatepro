import { Routes, Route, Navigate } from 'react-router-dom'
import { MainLayout } from '@/layouts/MainLayout'
import DashboardPage from '@/pages/DashboardPage'
import PortfolioPage from '@/pages/PortfolioPage'
import PropertiesPage from '@/pages/PropertiesPage'
import PropertyDetailPage from '@/pages/PropertyDetailPage'
import LeasesPage from '@/pages/LeasesPage'
import RevenuePage from '@/pages/RevenuePage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import DocumentsPage from '@/pages/DocumentsPage'
import ImportPage from '@/pages/ImportPage'
import SettingsPage from '@/pages/SettingsPage'

/**
 * Route map aligned with skills.md §"Priority modules":
 *   Property Management, Purchase Information, Lease Management,
 *   Revenue & Expense Management, Yield/NOI Calculations, Dashboard,
 *   Document Upload, CSV Import/Export.
 *
 * Vacancies / Repairs / Tasks live inside Property Detail tabs, not
 * as top-level routes. Notifications are deferred (skills.md §Future).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index                      element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"           element={<DashboardPage />} />
        <Route path="portfolio"           element={<PortfolioPage />} />
        <Route path="properties"          element={<PropertiesPage />} />
        <Route path="properties/:id"      element={<PropertyDetailPage />} />
        <Route path="leases"              element={<LeasesPage />} />
        <Route path="revenue"             element={<RevenuePage />} />
        <Route path="revenue/:propertyId" element={<RevenuePage />} />
        <Route path="analytics"           element={<AnalyticsPage />} />
        <Route path="documents"           element={<DocumentsPage />} />
        <Route path="import"              element={<ImportPage />} />
        <Route path="settings"            element={<SettingsPage />} />
        <Route path="*"                   element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
