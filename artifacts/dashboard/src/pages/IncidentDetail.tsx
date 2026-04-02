import { useState } from "react";
import {
  useGetIncident, useUpdateIncident, useGetIncidentTimeline,
  useListAlerts, useCreateAlert,
  getGetIncidentQueryKey, getGetIncidentTimelineQueryKey, getListAlertsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft, MapPin, Clock, AlertTriangle, Phone, MessageSquare,
  Bell, CheckCircle, Navigation, Hospital, Shield
} from "lucide-react";
import { severityColors, statusColors, statusSteps, formatTimeAgo, formatDistance } from "@/lib/severity";
import type { Status, Severity } from "@/lib/severity";

interface Props { id: number }

export default function IncidentDetail({ id }: Props) {
  const queryClient = useQueryClient();
  const [alertLoading, setAlertLoading] = useState<string | null>(null);

  const { data: incident, isLoading } = useGetIncident(id, {
    query: { enabled: !!id, queryKey: getGetIncidentQueryKey(id), refetchInterval: 5000 }
  });
  const { data: timeline } = useGetIncidentTimeline(id, {
    query: { enabled: !!id, queryKey: getGetIncidentTimelineQueryKey(id), refetchInterval: 5000 }
  });
  const { data: alerts } = useListAlerts(
    { incidentId: id },
    { query: { enabled: !!id, queryKey: getListAlertsQueryKey({ incidentId: id }), refetchInterval: 5000 } }
  );

  const updateIncident = useUpdateIncident();
  const createAlert = useCreateAlert();

  const handleStatusUpdate = async (newStatus: string) => {
    await updateIncident.mutateAsync({ id, data: { status: newStatus as "detected" | "notified" | "acknowledged" | "resolved" } });
    queryClient.invalidateQueries({ queryKey: getGetIncidentQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getGetIncidentTimelineQueryKey(id) });
  };

  const sendAlert = async (channel: "sms" | "call" | "system") => {
    if (!incident) return;
    setAlertLoading(channel);
    try {
      const messages: Record<string, string> = {
        sms: `EMERGENCY: Accident at ${incident.location}. Severity: ${incident.severity.toUpperCase()}. Immediate assistance required.`,
        call: `Emergency call: Accident detected at ${incident.location}`,
        system: `System alert: Incident #${incident.id} at ${incident.location} requires attention.`,
      };
      await createAlert.mutateAsync({
        data: {
          incidentId: id,
          channel,
          recipient: channel === "system" ? "Emergency Dispatch" : "+1-555-0100",
          message: messages[channel],
        }
      });
      queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey({ incidentId: id }) });
    } finally {
      setAlertLoading(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-64 text-muted-foreground text-sm">
        Loading incident...
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="p-6">
        <Link href="/incidents">
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="w-4 h-4" /> Back to Incidents
          </button>
        </Link>
        <div className="text-center text-muted-foreground py-12">Incident not found.</div>
      </div>
    );
  }

  const currentStepIdx = statusSteps.indexOf(incident.status as Status);

  return (
    <div className="p-6 space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link href="/incidents">
          <button data-testid="back-button" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium">Incident #{incident.id}</span>
      </div>

      <div className={`bg-card rounded-lg border shadow-sm p-5 border-l-4 ${
        incident.severity === "critical" ? "border-l-red-500" :
        incident.severity === "high" ? "border-l-orange-500" :
        incident.severity === "medium" ? "border-l-amber-500" : "border-l-green-500"
      }`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className={`w-5 h-5 ${
                incident.severity === "critical" ? "text-red-500" :
                incident.severity === "high" ? "text-orange-500" :
                incident.severity === "medium" ? "text-amber-500" : "text-green-500"
              }`} />
              <h1 className="text-lg font-bold text-foreground">{incident.location}</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-3">{incident.description}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5" />
              {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
              <span className="mx-2 text-border">|</span>
              <Clock className="w-3.5 h-3.5" />
              Detected {formatTimeAgo(incident.detectedAt)}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-sm px-2.5 py-1 rounded border font-medium capitalize ${severityColors[incident.severity as Severity]}`}>
              {incident.severity}
            </span>
            <span className={`text-sm px-2.5 py-1 rounded border font-medium capitalize ${statusColors[incident.status as Status]}`}>
              {incident.status}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-lg border shadow-sm p-5">
        <h2 className="text-sm font-semibold mb-4">Status Timeline</h2>
        <div className="flex items-center">
          {statusSteps.map((step, idx) => (
            <div key={step} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                  idx <= currentStepIdx
                    ? "bg-primary border-primary text-white"
                    : "bg-white border-muted-foreground/30 text-muted-foreground"
                }`}>
                  {idx < currentStepIdx ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-bold">{idx + 1}</span>
                  )}
                </div>
                <span className="text-xs mt-1.5 capitalize font-medium text-muted-foreground">{step}</span>
              </div>
              {idx < statusSteps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-1 mb-5 ${idx < currentStepIdx ? "bg-primary" : "bg-muted"}`} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t flex gap-2 flex-wrap">
          {statusSteps.map((step) => {
            const stepIdx = statusSteps.indexOf(step);
            const canUpdate = stepIdx === currentStepIdx + 1;
            return (
              <button
                key={step}
                data-testid={`update-status-${step}`}
                disabled={!canUpdate || updateIncident.isPending}
                onClick={() => canUpdate && handleStatusUpdate(step)}
                className={`text-xs px-3 py-1.5 rounded border font-medium capitalize transition-colors ${
                  canUpdate
                    ? "bg-primary text-white border-primary hover:bg-primary/90 cursor-pointer"
                    : "bg-muted text-muted-foreground border-muted cursor-not-allowed opacity-50"
                }`}
              >
                Mark as {step}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-card rounded-lg border shadow-sm p-5">
          <h2 className="text-sm font-semibold mb-4">Send Alerts</h2>
          <div className="space-y-2">
            <button
              data-testid="send-sms-alert"
              onClick={() => sendAlert("sms")}
              disabled={alertLoading === "sms"}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded border hover:bg-muted/50 transition-colors text-left disabled:opacity-60"
            >
              <MessageSquare className="w-4 h-4 text-blue-500" />
              <div>
                <div className="text-sm font-medium">Send SMS Alert</div>
                <div className="text-xs text-muted-foreground">Simulated — logs to alert history</div>
              </div>
              {alertLoading === "sms" && <span className="ml-auto text-xs text-muted-foreground">Sending...</span>}
            </button>
            <button
              data-testid="send-call-alert"
              onClick={() => sendAlert("call")}
              disabled={alertLoading === "call"}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded border hover:bg-muted/50 transition-colors text-left disabled:opacity-60"
            >
              <Phone className="w-4 h-4 text-green-500" />
              <div>
                <div className="text-sm font-medium">Trigger Phone Call</div>
                <div className="text-xs text-muted-foreground">Simulated — logs to alert history</div>
              </div>
              {alertLoading === "call" && <span className="ml-auto text-xs text-muted-foreground">Calling...</span>}
            </button>
            <button
              data-testid="send-system-alert"
              onClick={() => sendAlert("system")}
              disabled={alertLoading === "system"}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded border hover:bg-muted/50 transition-colors text-left disabled:opacity-60"
            >
              <Bell className="w-4 h-4 text-amber-500" />
              <div>
                <div className="text-sm font-medium">System Dispatch Alert</div>
                <div className="text-xs text-muted-foreground">Notifies emergency dispatch system</div>
              </div>
              {alertLoading === "system" && <span className="ml-auto text-xs text-muted-foreground">Sending...</span>}
            </button>
          </div>

          {alerts && alerts.length > 0 && (
            <div className="mt-4 pt-4 border-t space-y-2">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Alert History</div>
              {alerts.map((alert) => (
                <div key={alert.id} className="flex items-center gap-2 text-xs p-2 rounded bg-muted/50">
                  {alert.channel === "sms" && <MessageSquare className="w-3.5 h-3.5 text-blue-500" />}
                  {alert.channel === "call" && <Phone className="w-3.5 h-3.5 text-green-500" />}
                  {alert.channel === "system" && <Bell className="w-3.5 h-3.5 text-amber-500" />}
                  <span className="capitalize font-medium">{alert.channel}</span>
                  <span className="text-muted-foreground flex-1 truncate">{alert.recipient}</span>
                  <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                    alert.status === "sent" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}>{alert.status}</span>
                  <span className="text-muted-foreground">{formatTimeAgo(alert.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {incident.nearbyFacilities && incident.nearbyFacilities.length > 0 && (
          <div className="bg-card rounded-lg border shadow-sm p-5">
            <h2 className="text-sm font-semibold mb-4">Nearby Emergency Facilities</h2>
            <div className="space-y-2">
              {incident.nearbyFacilities.slice(0, 4).map((facility) => (
                <div key={facility.id} className="flex items-center gap-3 p-2.5 rounded border bg-muted/30">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    facility.type === "hospital" ? "bg-red-100" : "bg-blue-100"
                  }`}>
                    {facility.type === "hospital"
                      ? <Hospital className="w-4 h-4 text-red-500" />
                      : <Shield className="w-4 h-4 text-blue-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{facility.name}</div>
                    <div className="text-xs text-muted-foreground">{formatDistance(facility.distance)} away</div>
                    {facility.phone && <div className="text-xs text-muted-foreground">{facility.phone}</div>}
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/directions?from=${incident.latitude},${incident.longitude}&to=${facility.latitude},${facility.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`directions-${facility.id}`}
                    className="flex items-center gap-1 text-xs text-primary hover:underline flex-shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Navigation className="w-3 h-3" /> Directions
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {timeline && timeline.length > 0 && (
        <div className="bg-card rounded-lg border shadow-sm p-5">
          <h2 className="text-sm font-semibold mb-4">Event Timeline</h2>
          <div className="space-y-3">
            {timeline.map((event, idx) => (
              <div key={event.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-2.5 h-2.5 rounded-full mt-0.5 flex-shrink-0 ${
                    event.event === "detected" ? "bg-red-500" :
                    event.event === "notified" ? "bg-orange-500" :
                    event.event === "acknowledged" ? "bg-blue-500" : "bg-green-500"
                  }`} />
                  {idx < timeline.length - 1 && <div className="w-px flex-1 bg-border mt-1 mb-1" />}
                </div>
                <div className="pb-3 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium capitalize">{event.event}</span>
                    <span className="text-xs text-muted-foreground">{formatTimeAgo(event.timestamp)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{event.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
