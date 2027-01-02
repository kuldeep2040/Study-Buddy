// All the app's pages and who may see them.
// The pages are lazy: each is its own small file, fetched when needed (see utils/lazyPage.js).
import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AuthGate from './components/AuthGate.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/PublicOnlyRoute.jsx';
import FullPageStatus from './components/FullPageStatus.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import OnboardingRoute from './components/OnboardingRoute.jsx';
import { lazyPage } from './utils/lazyPage.js';

const LoginPage = lazyPage(() => import('./pages/LoginPage.jsx'), 'guest');
const SignupPage = lazyPage(() => import('./pages/SignupPage.jsx'), 'guest');
const ForgotPasswordPage = lazyPage(() => import('./pages/ForgotPasswordPage.jsx'), 'guest');
const AppLayout = lazyPage(() => import('./components/layout/AppLayout.jsx'));
const OnboardingPage = lazyPage(() => import('./pages/onboarding/OnboardingPage.jsx'));
const AddStudentProfilePage = lazyPage(() => import('./pages/onboarding/AddStudentProfilePage.jsx'));
const HomePage = lazyPage(() => import('./pages/HomePage.jsx'), 'student');
const StatsPage = lazyPage(() => import('./pages/StatsPage.jsx'), 'student');
const RevisePage = lazyPage(() => import('./pages/RevisePage.jsx'), 'student');
const SyllabusPage = lazyPage(() => import('./pages/SyllabusPage.jsx'), 'student');
const TestsPage = lazyPage(() => import('./pages/TestsPage.jsx'), 'student');
const SettingsPage = lazyPage(() => import('./pages/SettingsPage.jsx'), 'student');
const SupporterDashboardPage = lazyPage(() => import('./pages/SupporterDashboardPage.jsx'), 'supporter');
const StudentOverviewPage = lazyPage(() => import('./pages/StudentOverviewPage.jsx'), 'supporter');
const SupporterSettingsPage = lazyPage(() => import('./pages/SupporterSettingsPage.jsx'), 'supporter');

export default function App() {
  return (
    <AuthGate>
      <Suspense fallback={<FullPageStatus message="Loading Study Buddy…" />}>
        <Routes>
          {/* Only when logged OUT */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Logged in, onboarding not finished yet (either role) */}
          <Route element={<OnboardingRoute />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          {/* A supporter adding the student profile (one account, two profiles) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding/student" element={<AddStudentProfilePage />} />
          </Route>

          {/* Student profile */}
          <Route element={<ProtectedRoute profile="student" />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/syllabus" element={<SyllabusPage />} />
              <Route path="/tests" element={<TestsPage />} />
              <Route path="/revise" element={<RevisePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* History now lives at the bottom of Stats; keep old links working */}
              <Route path="/history" element={<Navigate to="/stats" replace />} />
            </Route>
          </Route>

          {/* Supporter profile */}
          <Route element={<ProtectedRoute profile="supporter" />}>
            <Route element={<AppLayout />}>
              <Route path="/supporter" element={<SupporterDashboardPage />} />
              <Route path="/supporter/students/:studentId" element={<StudentOverviewPage />} />
              <Route path="/supporter/settings" element={<SupporterSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthGate>
  );
}
