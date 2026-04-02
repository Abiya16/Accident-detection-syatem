import { useGetDashboardStats, useGetRecentIncidents, useGetIncidentTrend } from "@workspace/api-client-react";
import { AlertTriangle, Camera, Bell, Activity, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { Link } from "wouter";
import { severityColors, severityDotColors, statusColors, formatTimeAgo } from "@/lib/severity";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { refetchInterval: 5000 }
  });
  const { data: recent } = useGetRecentIncidents({
    query: { refetchInterval: 5000 }
  });
  const { data: trend } = useGetIncidentTrend();

  const statCards = [
    {
      label: "Active Incidents",
      value: stats?.activeIncidents ?? 0,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-200",
    },
    {
      label: "Cameras Online",
      value: statsLoading ? "-" : `${stats?.activeCameras ?? 0}/${stats?.totalCameras ?? 0}`,
      icon: Camera,
      color: "text-blue-600",
      bg: "bg-blue-50",
      border: "border-blue-200",
    },
    {
      label: "Alerts Sent",
      value: stats?.totalAlertsSent ?? 0,
      icon: Bell,
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-200",
    },
    {
      label: "Resolved Today",
      value: stats?.resolvedToday ?? 0,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
      border: "border-green-200",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground">Real-time accident monitoring and emergency response</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Activity className="w-3.5 h-3.5 text-green-500" />
          Live monitoring active
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`bg-card rounded-lg border p-4 shadow-sm`} data-testid={`stat-${card.label.toLowerCase().replace(/\s/g, "-")}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{card.label}</span>
              <div className={`w-8 h-8 rounded-md ${card.bg} ${card.border} border flex items-center justify-center`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <div className={`text-2xl font-bold ${statsLoading ? "text-muted-foreground" : "text-foreground"}`}>
              {statsLoading ? "..." : card.value}
            </div>
          </div>
        ))}
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(["critical", "high", "medium", "low"] as const).map((sev) => (
            <div key={sev} className="bg-card rounded-lg border p-3 shadow-sm flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${severityDotColors[sev]} flex-shrink-0`} />
              <div>
                <div className="text-xs text-muted-foreground capitalize">{sev}</div>
                <div className="text-lg font-bold">{stats.incidentsBySeverity[sev]}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-lg border shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">7-Day Incident Trend</h2>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </div>
          {trend && trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={trend} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { weekday: "short" })}
                />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 6, fontSize: 12 }}
                  labelFormatter={(v) => new Date(v).toLocaleDateString()}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Incidents" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          )}
        </div>

        <div className="bg-card rounded-lg border shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-foreground">Avg Response Time</h2>
            <Clock className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="text-4xl font-bold text-primary mb-1">
            {stats?.avgResponseTime ?? 0}
          </div>
          <div className="text-sm text-muted-foreground">minutes average</div>
          <div className="mt-4 pt-4 border-t">
            <div className="text-xs text-muted-foreground mb-1">Total Incidents</div>
            <div className="text-2xl font-bold">{stats?.totalIncidents ?? 0}</div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-lg border shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h2 className="text-sm font-semibold text-foreground">Recent Incidents (Last 24h)</h2>
          <Link href="/incidents">
            <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
          </Link>
        </div>
        <div className="divide-y">
          {recent && recent.length > 0 ? recent.slice(0, 8).map((incident) => (
            <Link key={incident.id} href={`/incidents/${incident.id}`}>
              <div
                data-testid={`incident-row-${incident.id}`}
                className={`flex items-center gap-4 px-4 py-3 hover:bg-muted/50 cursor-pointer border-l-4 ${
                  incident.severity === "critical" ? "border-l-red-500" :
                  incident.severity === "high" ? "border-l-orange-500" :
                  incident.severity === "medium" ? "border-l-amber-500" : "border-l-green-500"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{incident.location}</div>
                  <div className="text-xs text-muted-foreground truncate">{incident.description}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${severityColors[incident.severity as keyof typeof severityColors]}`}>
                    {incident.severity}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${statusColors[incident.status as keyof typeof statusColors]}`}>
                    {incident.status}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{formatTimeAgo(incident.detectedAt)}</span>
                </div>
              </div>
            </Link>
          )) : (
            <div className="px-4 py-8 text-center text-muted-foreground text-sm">No incidents in the last 24 hours</div>
          )}
        </div>
      </div>
    </div>
  );
}
