
/**
 * Main Application Component with Route-based Code Splitting
 * Implements lazy loading for improved performance
 */
import React, { useState, useEffect, lazy, Suspense } from 'react';

import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthProvider';
import { useAuth } from './hooks/useAuth';
import { SocketProvider } from './context/SocketProvider';
import { ThemeProvider } from './context/ThemeProvider';
import AppLayout from './components/AppLayout';
import Footer from './components/ui/Footer';

import CommandPalette from './components/CommandPalette';
import BackToTop from './components/BackToTop';
import Home from './pages/Home';
const CoverLetter = lazy(() => import("./pages/CoverLetter"));
const TextToResume = lazy(() => import("./pages/TextToResume"));
const JobTracker = lazy(() => import("./pages/JobTracker"));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Analytics = lazy(() => import('./pages/Analytics'));
const JobSearch = lazy(() => import('./pages/JobSearch'));
const ResumeBuilder = lazy(() => import('./pages/ResumeBuilder'));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));

const OpenRouterCallback = lazy(() => import("./pages/OpenRouterCallback"));
const Upload = lazy(() => import("./pages/Upload"));
const Enhance = lazy(() => import("./pages/Enhance"));
const ResumeView = lazy(() => import("./pages/ResumeView"));
const ResumeTemplates = lazy(() => import("./pages/ResumeTemplates"));
const ResumeExamples = lazy(() => import("./pages/ResumeExamples"));
const JobAlerts = lazy(() => import("./pages/JobAlerts"));
const InterviewPrep = lazy(() => import("./pages/InterviewPrep"));
const InterviewHistory = lazy(() => import("./pages/InterviewHistory"));
const InterviewReplay = lazy(() => import("./pages/InterviewReplay"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const SecuritySettings = lazy(() => import("./pages/SecuritySettings"));
const LinkedInOptimizer = lazy(() => import("./pages/LinkedInOptimizer"));
const Settings = lazy(() => import("./pages/Settings"));
const GithubCallback = lazy(() => import('./pages/auth/GithubCallback'));
const SkillGap = lazy(() => import("./pages/SkillGap"));
const SalaryEstimate = lazy(() => import("./pages/SalaryEstimate"));
const EmailGenerator = lazy(() => import("./pages/EmailGenerator"));
const CareerPath = lazy(() => import("./pages/CareerPath"));
const Outreach = lazy(() => import("./pages/Outreach"));
const ResumeHub = lazy(() => import("./pages/hubs/ResumeHub"));
const JobsHub = lazy(() => import("./pages/hubs/JobsHub"));
const CareerGrowthHub = lazy(() => import("./pages/hubs/CareerGrowthHub"));


const AdminLayout = lazy(() => import("./pages/admin/layout/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/views/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/views/AdminUsers"));
const SharedResumeView = lazy(() => import("./pages/SharedResumeView"));
const AdminLogins = lazy(() => import("./pages/admin/views/AdminLogins"));
const AdminBugs = lazy(() => import("./pages/admin/views/AdminBugs"));

import { NotFound } from './pages';

const PrivacyPolicy = lazy(() => import('./pages/LegalPrivacy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const CookiePolicy = lazy(() => import('./pages/LegalCookies'));





// Hub Imports
const GitHubDashboard = lazy(() => import('./pages/GitHubDashboard'));
const LinkedInDashboard = lazy(() => import('./pages/LinkedInDashboard'));
const RepoAnalyzerLanding = lazy(() => import('./pages/RepoAnalyzer/Landing'));
const RepoAnalyzerDashboard = lazy(() => import('./pages/RepoAnalyzer/Dashboard'));
const RepoAnalyzerWorkspace = lazy(() => import('./pages/RepoAnalyzer/Workspace'));

const ResumeBuilderLanding = lazy(() => import('./pages/features/ResumeBuilderLanding'));
const JobFinderLanding = lazy(() => import('./pages/features/JobFinderLanding'));
const MockInterviewLanding = lazy(() => import('./pages/features/MockInterviewLanding'));
const RecruitersLanding = lazy(() => import('./pages/features/RecruitersLanding'));
const GithubReadmeGeneratorLanding = lazy(() => import('./pages/features/GithubReadmeGeneratorLanding'));
const GithubReadmeGenerator = lazy(() => import('./pages/GithubReadmeGenerator'));

import ScrollToTop from "./components/ScrollToTop";

function LoadingScreen({ label }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
        <p className="text-muted-foreground font-medium">{label}</p>
      </div>
    </div>
  );
}


function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
          <p className="text-muted-foreground font-medium">Loading CareerPilot...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Remember where the user was headed so sign-in can return them there
    // instead of dumping them on the dashboard.
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <AppLayout>{children}</AppLayout>;
}


function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
          <p className="text-muted-foreground font-medium">Loading CareerPilot...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}


// Admin Route Wrapper
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen label="Checking permissions..." />;
  }

  // Note: we trust the backend to enforce the real check.
  // We can just check if they are logged in here, and rely on the backend.
  // Ideally, the user object would have a role property from the decoded token.
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user } = useAuth();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      {!!user && (
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          setIsOpen={setIsCommandPaletteOpen}
        />
      )}
      <div className="bg-mesh" />
      <BackToTop />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          className: "careerpilot-toast",
          style: {
            background: "var(--card)",
            color: "var(--foreground)",
            borderRadius: "var(--radius)",
            border: "1px solid var(--border)",
            backdropFilter: "blur(8px)",
          },
          success: {
            iconTheme: { primary: "#10B981", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "#EF4444", secondary: "#fff" },
          },
        }}
      />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicRoute><Home /></PublicRoute>} />
        <Route path="/login/*" element={<PublicRoute><Suspense fallback={<LoadingScreen label="Loading Login..." />}><Login /></Suspense></PublicRoute>} />
        <Route path="/register/*" element={<PublicRoute><Suspense fallback={<LoadingScreen label="Loading Registration..." />}><Register /></Suspense></PublicRoute>} />

        <Route path="/auth/openrouter/callback" element={<Suspense fallback={<LoadingScreen label="Loading callback..." />}><OpenRouterCallback /></Suspense>} />

        {/* Feature SaaS Landing Pages (Clean Slugs) */}
        <Route path="/resume-builder" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><ResumeBuilderLanding /></Suspense>} />
        <Route path="/job-finder" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><JobFinderLanding /></Suspense>} />
        <Route path="/mock-interview" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><MockInterviewLanding /></Suspense>} />
        <Route path="/recruiters" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><RecruitersLanding /></Suspense>} />
        <Route path="/readme-generator" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><GithubReadmeGeneratorLanding /></Suspense>} />
        <Route path="/readme-generator/generate" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading README Generator..." />}><GithubReadmeGenerator /></Suspense></ProtectedRoute>} />

        {/* Legacy Landing Redirects */}
        <Route path="/resume-builder-landing" element={<Navigate to="/resume-builder" replace />} />
        <Route path="/ai-interview" element={<Navigate to="/mock-interview" replace />} />

        {/* Legal Pages (Public) */}
        <Route path="/privacy" element={<Suspense fallback={null}><PrivacyPolicy /></Suspense>} />
        <Route path="/terms" element={<Suspense fallback={null}><TermsOfService /></Suspense>} />
        <Route path="/cookies" element={<Suspense fallback={null}><CookiePolicy /></Suspense>} />

        <Route path="/cover-letter" element={<Suspense fallback={<LoadingScreen label="Loading..." />}><CoverLetter /></Suspense>} />
        {/* Core Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading Dashboard..." />}>
                <Dashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/analytics"
          element={
            <Suspense fallback={<LoadingScreen label="Loading Analytics..." />}>
              <Analytics />
            </Suspense>
          }
        />
        <Route path="/upload" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Upload..." />}><Upload /></Suspense></ProtectedRoute>} />
        <Route
          path="/shared/:shareToken" element={<SharedResumeView />} />
        <Route path="/resume-builder/build"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading Resume Builder..." />}>
                <ResumeBuilder />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/text-to-resume" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Text to Resume..." />}><Suspense fallback={<LoadingScreen label="Loading..." />}><TextToResume /></Suspense></Suspense></ProtectedRoute>} />
        <Route path="/enhance/:resumeId" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Resume Enhancer..." />}><Enhance /></Suspense></ProtectedRoute>} />
        <Route path="/resume/:resumeId" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Resume..." />}><ResumeView /></Suspense></ProtectedRoute>} />
        <Route path="/resume-templates" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Templates..." />}><ResumeTemplates /></Suspense></ProtectedRoute>} />
        <Route path="/resume-examples" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Examples..." />}><ResumeExamples /></Suspense></ProtectedRoute>} />
        <Route
          path="/job-finder/search"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading Jobs..." />}>
                <JobSearch />
              </Suspense>
            </ProtectedRoute>
          }
        />
        {/* Legacy redirect for jobs */}
        <Route path="/jobs" element={<Navigate to="/job-finder/search" replace />} />
        <Route path="/job-alerts" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Job Alerts..." />}><JobAlerts /></Suspense></ProtectedRoute>} />
        <Route path="/job-tracker" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Job Tracker..." />}><Suspense fallback={<LoadingScreen label="Loading..." />}><JobTracker /></Suspense></Suspense></ProtectedRoute>} />
        <Route path="/mock-interview/practice" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Interview Prep..." />}><InterviewPrep /></Suspense></ProtectedRoute>} />
        {/* Legacy redirect for interview-prep */}
        <Route path="/interview-prep" element={<Navigate to="/mock-interview/practice" replace />} />
        <Route
          path="/interview-history"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading Interview History..." />}>
                <InterviewHistory />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/interview-history/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading Interview Replay..." />}>
                <InterviewReplay />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/profile" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Profile..." />}><UserProfile /></Suspense></ProtectedRoute>} />
        <Route path="/profile/:uid" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Profile..." />}><UserProfile /></Suspense></ProtectedRoute>} />
        <Route path="/security" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Security Settings..." />}><SecuritySettings /></Suspense></ProtectedRoute>} />
        <Route path="/linkedin-optimizer" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading LinkedIn Optimizer..." />}><LinkedInOptimizer /></Suspense></ProtectedRoute>} />
        <Route path="/skill-gap" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Skill Gap Analyzer..." />}><SkillGap /></Suspense></ProtectedRoute>} />
        <Route path="/salary-estimate" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Salary Estimator..." />}><SalaryEstimate /></Suspense></ProtectedRoute>} />
        <Route path="/email-generator" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Email Generator..." />}><EmailGenerator /></Suspense></ProtectedRoute>} />
        <Route path="/career-path" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Career Trajectory..." />}><CareerPath /></Suspense></ProtectedRoute>} />
        <Route path="/outreach" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Cold Outreach..." />}><Outreach /></Suspense></ProtectedRoute>} />
        <Route path="/auth/github/callback" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Completing GitHub connection..." />}><GithubCallback /></Suspense></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Settings..." />}><Settings /></Suspense></ProtectedRoute>} />


        {/* Admin Routes */}
        <Route path="/admin" element={
          <AdminRoute>
            <Suspense fallback={<LoadingScreen label="Loading Admin..." />}>
              <AdminLayout />
            </Suspense>
          </AdminRoute>
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="logins" element={<AdminLogins />} />
          <Route path="bugs" element={<AdminBugs />} />
        </Route>

        {/* Hub Routes */}
        <Route path="/hub/resume" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Resume Hub..." />}><ResumeHub /></Suspense></ProtectedRoute>} />
        <Route path="/hub/jobs" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Jobs Hub..." />}><JobsHub /></Suspense></ProtectedRoute>} />
        <Route path="/hub/career" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Career Hub..." />}><CareerGrowthHub /></Suspense></ProtectedRoute>} />
        <Route
          path="/github-dashboard"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading GitHub Dashboard..." />}>
                <GitHubDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/github"
          element={
            <ProtectedRoute>
              <Suspense fallback={<div className="flex justify-center items-center h-screen">Loading GitHub Dashboard...</div>}>
                <GitHubDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path="/linkedin-dashboard"
          element={
            <ProtectedRoute>
              <Suspense fallback={<LoadingScreen label="Loading LinkedIn Dashboard..." />}>
                <LinkedInDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/linkedin"
          element={
            <ProtectedRoute>
              <Suspense fallback={<div className="flex justify-center items-center h-screen">Loading LinkedIn Dashboard...</div>}>
                <LinkedInDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route path="/repo-analyzer" element={<Suspense fallback={<LoadingScreen label="Loading Repo Analyzer..." />}><RepoAnalyzerLanding /></Suspense>} />
        <Route path="/repo-analyzer/dashboard" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Repo Analyzer Dashboard..." />}><RepoAnalyzerDashboard /></Suspense></ProtectedRoute>} />
        <Route path="/repo-analyzer/workspace" element={<ProtectedRoute><Suspense fallback={<LoadingScreen label="Loading Repo Analyzer Workspace..." />}><RepoAnalyzerWorkspace /></Suspense></ProtectedRoute>} />

        {/* Catch-All Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
