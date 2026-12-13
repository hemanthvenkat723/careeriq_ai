
import {
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Target,
  UserCircle,
  Sparkles,
  ChevronRight,
  Activity,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Student Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "Student Profile", icon: UserCircle },
  { id: "resume", label: "AI Resume Analyzer", icon: FileText },
  { id: "career", label: "Career Engine", icon: Compass },
  { id: "skills", label: "Skill Gap Analyzer", icon: Target },
  { id: "roadmap", label: "Learning Roadmap", icon: GraduationCap },
  { id: "interview", label: "Interview Assistant", icon: MessageSquare },
  { id: "overview", label: "System Health", icon: Activity },
];

export function AppShell({
  children,
  backendConnected,
  activePage,
  onNavigate,
  user,
  onLogout,
}) {
  const currentItem =
    NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  const initials = (user?.full_name || "Student")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const apiStatus =
    backendConnected === true
      ? "Connected"
      : backendConnected === false
        ? "Offline"
        : "Checking";

  return (
    <div className="min-h-screen bg-[#f5f6fc] text-slate-900">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[270px] shrink-0 flex-col border-r border-white/10 bg-[#111329] text-white lg:flex">
          <div className="flex h-[82px] items-center gap-3 border-b border-white/10 px-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-900/40">
              <Briefcase className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                CareerIQ <span className="text-violet-400">AI</span>
              </h2>
              <p className="text-[11px] tracking-wide text-slate-400">
                YOUR AI CAREER CO-PILOT
              </p>
            </div>
          </div>

          <div className="px-5 pb-2 pt-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Workspace
            </p>
          </div>

          <nav
            className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
            aria-label="Primary Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={selected ? "page" : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[13px] font-medium transition-all duration-200 ${selected
                    ? "bg-gradient-to-r from-violet-600/30 to-indigo-600/20 text-white shadow-inner ring-1 ring-violet-400/20"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                    }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${selected
                      ? "text-violet-300"
                      : "text-slate-500 group-hover:text-violet-300"
                      }`}
                  />
                  <span className="flex-1">{item.label}</span>
                  {selected && (
                    <ChevronRight className="h-4 w-4 text-violet-300" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mx-4 mb-4 rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/15 to-indigo-500/5 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-300" />
              <span className="text-xs font-semibold text-violet-200">
                CareerIQ Intelligence
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Build your skills. Discover opportunities. Get career-ready.
            </p>
          </div>

          {user && (
            <div className="border-t border-white/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.full_name}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Main Application */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-9">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200 lg:hidden">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                    {currentItem.label}
                  </h1>
                </div>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Your personalized career intelligence workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
              <span
                className={`h-2 w-2 rounded-full ${backendConnected === true
                  ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                  : backendConnected === false
                    ? "bg-rose-500"
                    : "bg-amber-400"
                  }`}
              />
              <span className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                API {apiStatus}
              </span>
            </div>
          </header>

          {/* Mobile Navigation */}
          <nav
            className="sticky top-[76px] z-20 flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-3 py-3 lg:hidden"
            aria-label="Mobile Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={selected ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${selected
                    ? "bg-violet-600 text-white shadow-md shadow-violet-200"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Page Content */}
          <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-9">
            {children}
          </main>

          <footer className="border-t border-slate-200/70 px-6 py-4 text-center text-[11px] text-slate-400">
            CareerIQ AI · Your AI Career Co-Pilot
          </footer>
        </div>
      </div>
    </div>
  );
}
