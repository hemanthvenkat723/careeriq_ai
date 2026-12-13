import { useCallback, useEffect, useState } from "react";
import { AppShell } from "./components/layout/AppShell";
import { useAuth } from "./context/AuthContext";
import { AuthPage } from "./pages/AuthPage";
import { CareerEnginePage } from "./pages/CareerEnginePage";
import { DashboardPage } from "./pages/DashboardPage";
import { InterviewPrepPage } from "./pages/InterviewPrepPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ResumeAnalyzerPage } from "./pages/ResumeAnalyzerPage";
import { RoadmapPage } from "./pages/RoadmapPage";
import { SkillGapPage } from "./pages/SkillGapPage";
import { SystemSetupPage } from "./pages/SystemSetupPage";
import { fetchSystemHealth } from "./services/healthService";

export function App() {
  const { user, isAuthenticated, initializing, logout } = useAuth();
  const [activePage, setActivePage] = useState("dashboard");
  const [selectedGapRole, setSelectedGapRole] = useState("");
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(null);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await fetchSystemHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setHealthError(err.message || "Failed to connect to backend API.");
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const backendConnected = healthLoading
    ? null
    : !healthError && health?.status === "healthy";

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Verifying CareerIQ AI session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage backendConnected={backendConnected} />;
  }

  return (
    <AppShell
      backendConnected={backendConnected}
      activePage={activePage}
      onNavigate={setActivePage}
      user={user}
      onLogout={logout}
    >
      {activePage === "dashboard" ? (
        <DashboardPage onNavigate={setActivePage} />
      ) : activePage === "profile" ? (
        <ProfilePage />
      ) : activePage === "resume" ? (
        <ResumeAnalyzerPage />
      ) : activePage === "career" ? (
        <CareerEnginePage
          onSelectRoleForGap={(roleTitle) => {
            setSelectedGapRole(roleTitle);
            setActivePage("skills");
          }}
        />
      ) : activePage === "skills" ? (
        <SkillGapPage initialTargetRole={selectedGapRole} />
      ) : activePage === "roadmap" ? (
        <RoadmapPage />
      ) : activePage === "interview" ? (
        <InterviewPrepPage />
      ) : (
        <SystemSetupPage
          health={health}
          loading={healthLoading}
          error={healthError}
          onRefresh={loadHealth}
        />
      )}
    </AppShell>
  );
}

export default App;
