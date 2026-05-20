import { Routes, Route, Navigate } from 'react-router-dom'
import { MainLayout } from '@/layouts/MainLayout'
import DashboardPage from '@/pages/DashboardPage'
import PropertiesPage from '@/pages/PropertiesPage'
import PropertyDetailPage from '@/pages/PropertyDetailPage'
import PropertyFormPage from '@/pages/PropertyFormPage'
import LeasesPage from '@/pages/LeasesPage'
import RevenuePage from '@/pages/RevenuePage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import DocumentsPage from '@/pages/DocumentsPage'
import ImportPage from '@/pages/ImportPage'
import SettingsPage from '@/pages/SettingsPage'

/**
 * Route map aligned with skills.md §"Priority modules". Dashboard
 * is now the unified KPI + portfolio view (replaces the old separate
 * /portfolio route).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index                      element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"           element={<DashboardPage />} />
        <Route path="portfolio"           element={<Navigate to="/dashboard" replace />} />
        <Route path="properties"          element={<PropertiesPage />} />
        <Route path="properties/new"      element={<PropertyFormPage />} />
        <Route path="properties/:id/edit" element={<PropertyFormPage />} />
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
