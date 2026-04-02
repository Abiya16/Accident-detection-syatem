import { useState } from "react";
import { useListIncidents } from "@workspace/api-client-react";
import { Link } from "wouter";
import { AlertTriangle, Filter } from "lucide-react";
import { severityColors, statusColors, formatTimeAgo } from "@/lib/severity";

const SEVERITY_OPTIONS = ["", "low", "medium", "high", "critical"] as const;
const STATUS_OPTIONS = ["", "detected", "notified", "acknowledged", "resolved"] as const;

export default function Incidents() {
  const [status, setStatus] = useState<string>("");
  const [severity, setSeverity] = useState<string>("");

  const { data: incidents, isLoading } = useListIncidents(
    {
      status: status as "detected" | "notified" | "acknowledged" | "resolved" | undefined,
      severity: severity as "low" | "medium" | "high" | "critical" | undefined,
      limit: 100,
    },
    { query: { refetchInterval: 5000 } }
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Incidents</h1>
          <p className="text-sm text-muted-foreground">All detected accident incidents</p>
        </div>
        <div className="text-sm text-muted-foreground">{incidents?.length ?? 0} incidents</div>
      </div>

      <div className="bg-card rounded-lg border shadow-sm p-3 flex items-center gap-3">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <select
          data-testid="filter-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="text-sm border rounded px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map(s => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
        <select
          data-testid="filter-severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="text-sm border rounded px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.filter(Boolean).map(s => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
        {(status || severity) && (
          <button
            onClick={() => { setStatus(""); setSeverity(""); }}
            className="text-xs text-primary hover:underline ml-auto"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="bg-card rounded-lg border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Loading incidents...</div>
        ) : incidents && incidents.length > 0 ? (
          <div className="divide-y">
            {incidents.map((incident) => (
              <Link key={incident.id} href={`/incidents/${incident.id}`}>
                <div
                  data-testid={`incident-row-${incident.id}`}
                  className={`flex items-start gap-4 px-4 py-4 hover:bg-muted/40 cursor-pointer border-l-4 transition-colors ${
                    incident.severity === "critical" ? "border-l-red-500" :
                    incident.severity === "high" ? "border-l-orange-500" :
                    incident.severity === "medium" ? "border-l-amber-500" : "border-l-green-500"
                  }`}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <AlertTriangle className={`w-4 h-4 ${
                      incident.severity === "critical" ? "text-red-500" :
                      incident.severity === "high" ? "text-orange-500" :
                      incident.severity === "medium" ? "text-amber-500" : "text-green-500"
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-foreground">#{incident.id}</span>
                      <span className="text-sm text-foreground truncate">{incident.location}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mb-2 line-clamp-1">{incident.description}</div>
                    <div className="text-xs text-muted-foreground">Camera: {incident.cameraName}</div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${severityColors[incident.severity as keyof typeof severityColors]}`}>
                        {incident.severity}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${statusColors[incident.status as keyof typeof statusColors]}`}>
                        {incident.status}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatTimeAgo(incident.detectedAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground text-sm">No incidents found</div>
        )}
      </div>
    </div>
  );
}
