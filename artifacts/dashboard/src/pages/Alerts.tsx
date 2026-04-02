import { useListAlerts } from "@workspace/api-client-react";
import { Phone, MessageSquare, Bell, CheckCircle, XCircle, Clock } from "lucide-react";
import { Link } from "wouter";
import { formatTimeAgo } from "@/lib/severity";

const channelIcon = (channel: string) => {
  switch (channel) {
    case "sms": return <MessageSquare className="w-4 h-4 text-blue-500" />;
    case "call": return <Phone className="w-4 h-4 text-green-500" />;
    case "system": return <Bell className="w-4 h-4 text-amber-500" />;
    default: return <Bell className="w-4 h-4 text-muted-foreground" />;
  }
};

const channelColors: Record<string, string> = {
  sms: "bg-blue-50 border-blue-200 text-blue-700",
  call: "bg-green-50 border-green-200 text-green-700",
  system: "bg-amber-50 border-amber-200 text-amber-700",
  email: "bg-purple-50 border-purple-200 text-purple-700",
};

export default function Alerts() {
  const { data: alerts, isLoading } = useListAlerts({}, { query: { refetchInterval: 5000 } });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Alert Log</h1>
          <p className="text-sm text-muted-foreground">History of all dispatched emergency alerts</p>
        </div>
        <div className="text-sm text-muted-foreground">{alerts?.length ?? 0} total alerts</div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {["sms", "call", "system"].map((channel) => {
          const count = alerts?.filter(a => a.channel === channel).length ?? 0;
          return (
            <div key={channel} className="bg-card rounded-lg border shadow-sm p-4 flex items-center gap-3">
              {channelIcon(channel)}
              <div>
                <div className="text-lg font-bold">{count}</div>
                <div className="text-xs text-muted-foreground capitalize">{channel} alerts</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-card rounded-lg border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground text-sm">Loading alerts...</div>
        ) : alerts && alerts.length > 0 ? (
          <div className="divide-y">
            {alerts.slice().reverse().map((alert) => (
              <div key={alert.id} data-testid={`alert-row-${alert.id}`} className="flex items-start gap-4 px-4 py-4">
                <div className="flex-shrink-0 mt-0.5">{channelIcon(alert.channel)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${channelColors[alert.channel] ?? "bg-muted"}`}>
                      {alert.channel}
                    </span>
                    <Link href={`/incidents/${alert.incidentId}`}>
                      <span className="text-xs text-primary hover:underline cursor-pointer">Incident #{alert.incidentId}</span>
                    </Link>
                  </div>
                  <div className="text-xs text-muted-foreground mb-1">To: {alert.recipient}</div>
                  <div className="text-sm text-foreground line-clamp-2">{alert.message}</div>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <div className={`flex items-center gap-1 text-xs font-medium ${
                    alert.status === "sent" ? "text-green-600" : "text-red-500"
                  }`}>
                    {alert.status === "sent" ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {alert.status}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {formatTimeAgo(alert.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground text-sm">No alerts sent yet</div>
        )}
      </div>
    </div>
  );
}
