import { RefreshCw, Server, Database, Cpu, Layers } from "lucide-react";
import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { API_BASE_URL } from "../services/apiClient";

export function SystemSetupPage({ health, loading, error, onRefresh }) {
  return (
    <div className="space-y-6">
      <Card
        title="Backend & Infrastructure Diagnostics"
        subtitle={`Live status retrieved from ${API_BASE_URL}/health`}
        action={
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        }
      >
        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p className="font-semibold">Unable to verify backend connectivity</p>
            <p className="mt-1 text-rose-700">{error}</p>
            <p className="mt-2 text-xs text-rose-600">
              Confirm the FastAPI server is running on{" "}
              <code className="rounded bg-rose-100 px-1 py-0.5">{API_BASE_URL}</code>.
            </p>
          </div>
        ) : loading && !health ? (
          <p className="text-sm text-slate-500">Connecting to FastAPI backend...</p>
        ) : health ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Server className="h-4 w-4 text-indigo-600" />
                  FastAPI Service
                </span>
                <StatusBadge
                  label={health.status}
                  variant={health.status === "healthy" ? "success" : "warning"}
                />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {health.app_name}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                v{health.version} ({health.environment})
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Database className="h-4 w-4 text-indigo-600" />
                  SQLite Database
                </span>
                <StatusBadge
                  label={health.database}
                  variant={health.database === "connected" ? "success" : "error"}
                />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                SQLAlchemy + SQLite
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Verified via live health query
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Cpu className="h-4 w-4 text-indigo-600" />
                  AI / LLM Mode
                </span>
                <StatusBadge
                  label={
                    health.llm_mode === "configured" ? "API Key Set" : "Fallback Ready"
                  }
                  variant={health.llm_mode === "configured" ? "info" : "neutral"}
                />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {health.llm_mode === "configured"
                  ? "External LLM Enabled"
                  : "Deterministic / ML Fallback"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Secrets loaded strictly from env
              </p>
            </div>
          </div>
        ) : null}
      </Card>

      <Card
        title="Platform Module Architecture"
        subtitle="Modular endpoints and services registered for phased implementation"
      >
        {health?.modules ? (
          <div className="grid gap-3 md:grid-cols-2">
            {health.modules.map((mod) => (
              <div
                key={mod.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{mod.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{mod.description}</p>
                  </div>
                </div>
                <StatusBadge
                  label={mod.status === "active" ? "Active" : "Planned"}
                  variant={mod.status === "active" ? "success" : "neutral"}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Module inventory will display once the backend health endpoint responds.
          </p>
        )}
      </Card>
    </div>
  );
}
