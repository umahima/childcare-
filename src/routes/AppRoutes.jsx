import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import SiteLayout from '../layouts/SiteLayout.jsx'
import Home from '../pages/Home.jsx'
import About from '../pages/About.jsx'
import Services from '../pages/Services.jsx'
import FindDaycare from '../pages/FindDaycare.jsx'
import CenterDetails from '../pages/CenterDetails.jsx'
import Pricing from '../pages/Pricing.jsx'
import Contact from '../pages/Contact.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'
import ForgotPassword from '../pages/ForgotPassword.jsx'
import ResetPassword from '../pages/ResetPassword.jsx'
import NotFound from '../pages/NotFound.jsx'
import DashboardLayout from '../dashboard/DashboardLayout.jsx'
import DashboardOverview from '../dashboard/pages/DashboardOverview.jsx'
import ProfilePage from '../dashboard/pages/ProfilePage.jsx'
import ChildrenPage from '../dashboard/pages/ChildrenPage.jsx'
import SearchCentersPage from '../dashboard/pages/SearchCentersPage.jsx'
import DashboardCenterDetails from '../dashboard/pages/DashboardCenterDetails.jsx'
import CreateBookingPage from '../dashboard/pages/CreateBookingPage.jsx'
import BookingsPage from '../dashboard/pages/BookingsPage.jsx'
import SubscriptionsPage from '../dashboard/pages/SubscriptionsPage.jsx'
import PaymentsPage from '../dashboard/pages/PaymentsPage.jsx'
import NotificationsPage from '../dashboard/pages/NotificationsPage.jsx'
import ReviewsPage from '../dashboard/pages/ReviewsPage.jsx'
import CctvSafetyPage from '../dashboard/pages/CctvSafetyPage.jsx'
import { DashboardProvider } from '../dashboard/DashboardContext.jsx'
import ProviderLayout from '../provider/ProviderLayout.jsx'
import ProviderOverview from '../provider/pages/ProviderOverview.jsx'
import ProviderRegistration from '../provider/pages/ProviderRegistration.jsx'
import CenterManagement from '../provider/pages/CenterManagement.jsx'
import CctvManagement from '../provider/pages/CctvManagement.jsx'
import CaregiversPage from '../provider/pages/CaregiversPage.jsx'
import AvailabilityPage from '../provider/pages/AvailabilityPage.jsx'
import ProviderPricing from '../provider/pages/ProviderPricing.jsx'
import BookingRequests from '../provider/pages/BookingRequests.jsx'
import BookingSchedule from '../provider/pages/BookingSchedule.jsx'
import EarningsPage from '../provider/pages/EarningsPage.jsx'
import AnalyticsPage from '../provider/pages/AnalyticsPage.jsx'
import { ProviderProvider } from '../provider/ProviderProvider.jsx'
import RequireRole from '../auth/RequireRole.jsx'

const AdminRouteGroup = lazy(() => import('../admin/components/AdminRouteGroup.jsx'))
const RequireAdmin = lazy(() => import('../admin/components/RequireAdmin.jsx'))
const AdminLayout = lazy(() => import('../admin/components/AdminLayout.jsx'))
const AdminDataProvider = lazy(() => import('../admin/data/AdminDataProvider.jsx'))
const AdminLoginPage = lazy(() => import('../admin/pages/AdminLoginPage.jsx'))
const AdminOverviewPage = lazy(() => import('../admin/pages/AdminOverviewPage.jsx'))
const ParentsPage = lazy(() => import('../admin/pages/ParentsPage.jsx'))
const ProvidersPage = lazy(() => import('../admin/pages/ProvidersPage.jsx'))
const CentersPage = lazy(() => import('../admin/pages/CentersPage.jsx'))
const AdminCaregiversPage = lazy(() => import('../admin/pages/CaregiversPage.jsx'))
const AdminCctvVerificationPage = lazy(() => import('../admin/pages/CctvVerificationPage.jsx'))
const DocumentsPage = lazy(() => import('../admin/pages/DocumentsPage.jsx'))
const AdminBookingsPage = lazy(() => import('../admin/pages/BookingsPage.jsx'))
const DisputesPage = lazy(() => import('../admin/pages/DisputesPage.jsx'))
const CategoriesPage = lazy(() => import('../admin/pages/CategoriesPage.jsx'))
const AgeGroupsPage = lazy(() => import('../admin/pages/AgeGroupsPage.jsx'))
const ContentPage = lazy(() => import('../admin/pages/ContentPage.jsx'))
const ReportsPage = lazy(() => import('../admin/pages/ReportsPage.jsx'))
const AdminReviewsPage = lazy(() => import('../admin/pages/ReviewsPage.jsx'))

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="admin" element={<Suspense fallback={<div className="admin-auth-checking">Loading admin console…</div>}><AdminRouteGroup /></Suspense>}>
        <Route path="login" element={<AdminLoginPage />} />
        <Route element={<RequireAdmin />}>
          <Route element={<AdminDataProvider><AdminLayout /></AdminDataProvider>}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="parents" element={<ParentsPage />} />
            <Route path="providers" element={<ProvidersPage />} />
            <Route path="centers" element={<CentersPage />} />
            <Route path="cctv" element={<AdminCctvVerificationPage />} />
            <Route path="caregivers" element={<AdminCaregiversPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="disputes" element={<DisputesPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="age-groups" element={<AgeGroupsPage />} />
            <Route path="content" element={<ContentPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<RequireRole role="parent" />}>
        <Route path="dashboard" element={<DashboardProvider><DashboardLayout /></DashboardProvider>}>
          <Route index element={<DashboardOverview />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="children" element={<ChildrenPage />} />
          <Route path="centers" element={<SearchCentersPage />} />
          <Route path="centers/:centerId" element={<DashboardCenterDetails />} />
          <Route path="cctv" element={<CctvSafetyPage />} />
          <Route path="bookings/new" element={<CreateBookingPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="subscriptions" element={<SubscriptionsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
        </Route>
      </Route>
      <Route element={<RequireRole role="provider" />}>
        <Route path="provider" element={<ProviderProvider><ProviderLayout /></ProviderProvider>}>
          <Route index element={<ProviderOverview />} />
          <Route path="registration" element={<ProviderRegistration />} />
          <Route path="center" element={<CenterManagement />} />
          <Route path="cctv" element={<CctvManagement />} />
          <Route path="caregivers" element={<CaregiversPage />} />
          <Route path="availability" element={<AvailabilityPage />} />
          <Route path="pricing" element={<ProviderPricing />} />
          <Route path="requests" element={<BookingRequests />} />
          <Route path="schedule" element={<BookingSchedule />} />
          <Route path="earnings" element={<EarningsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
        </Route>
      </Route>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="find-daycare" element={<FindDaycare />} />
        <Route path="centers/:centerId" element={<CenterDetails />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
