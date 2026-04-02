import { useEffect, useState } from "react";
import { useListCameras, useListIncidents } from "@workspace/api-client-react";
import { MapPin, Camera, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { severityColors } from "@/lib/severity";

export default function LiveMap() {
  const { data: cameras } = useListCameras({ query: { refetchInterval: 10000 } });
  const { data: incidents } = useListIncidents(
    { limit: 50 },
    { query: { refetchInterval: 5000 } }
  );
  const [MapComponent, setMapComponent] = useState<React.ComponentType | null>(null);

  const activeIncidents = incidents?.filter(i => i.status !== "resolved") ?? [];

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      import("react-leaflet"),
      import("leaflet"),
    ]).then(([leafletReact, L]) => {
      if (cancelled) return;
      const { MapContainer, TileLayer, Marker, Popup, Circle } = leafletReact;

      delete (L.default.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.default.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });

      const redIcon = L.default.icon({
        iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
      });

      const Map = () => (
        <MapContainer
          center={[40.7128, -74.006]}
          zoom={12}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {cameras?.map((camera) => (
            <Marker key={`camera-${camera.id}`} position={[camera.latitude, camera.longitude]}>
              <Popup>
                <div className="text-sm">
                  <strong>{camera.name}</strong>
                  <div className="text-xs text-muted-foreground">{camera.location}</div>
                  <div className={`text-xs mt-1 capitalize font-medium ${
                    camera.status === "detecting" ? "text-red-600" :
                    camera.active ? "text-green-600" : "text-gray-500"
                  }`}>{camera.active ? camera.status : "offline"}</div>
                </div>
              </Popup>
            </Marker>
          ))}
          {activeIncidents.map((incident) => (
            <div key={`incident-${incident.id}`}>
              <Marker position={[incident.latitude, incident.longitude]} icon={redIcon}>
                <Popup>
                  <div className="text-sm max-w-48">
                    <div className="font-bold text-red-600 mb-1">Incident #{incident.id}</div>
                    <div className="font-medium">{incident.location}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{incident.description}</div>
                    <div className="flex gap-1 mt-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded border capitalize ${severityColors[incident.severity as keyof typeof severityColors]}`}>
                        {incident.severity}
                      </span>
                    </div>
                    <a
                      href={`/incidents/${incident.id}`}
                      className="text-xs text-blue-600 hover:underline mt-1 block"
                    >
                      View Details
                    </a>
                  </div>
                </Popup>
              </Marker>
              <Circle
                center={[incident.latitude, incident.longitude]}
                radius={100}
                color={incident.severity === "critical" ? "#ef4444" : incident.severity === "high" ? "#f97316" : "#f59e0b"}
                fillOpacity={0.15}
              />
            </div>
          ))}
        </MapContainer>
      );

      setMapComponent(() => Map);
    });

    return () => { cancelled = true; };
  }, [cameras, activeIncidents]);

  return (
    <div className="p-6 space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Live Map</h1>
          <p className="text-sm text-muted-foreground">Real-time camera and incident locations</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            Cameras ({cameras?.length ?? 0})
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            Active Incidents ({activeIncidents.length})
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-[500px] bg-card rounded-lg border shadow-sm overflow-hidden">
        {MapComponent ? (
          <MapComponent />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
            Loading map...
          </div>
        )}
      </div>

      {activeIncidents.length > 0 && (
        <div className="bg-card rounded-lg border shadow-sm p-4">
          <h2 className="text-sm font-semibold mb-3">Active Incidents</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeIncidents.map((incident) => (
              <Link key={incident.id} href={`/incidents/${incident.id}`}>
                <div className={`p-3 rounded border cursor-pointer hover:shadow-sm transition-shadow border-l-4 ${
                  incident.severity === "critical" ? "border-l-red-500" :
                  incident.severity === "high" ? "border-l-orange-500" :
                  incident.severity === "medium" ? "border-l-amber-500" : "border-l-green-500"
                }`}>
                  <div className="flex items-center gap-2 mb-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    <span className="text-xs font-medium">#{incident.id}</span>
                  </div>
                  <div className="text-xs text-foreground font-medium truncate">{incident.location}</div>
                  <div className="text-xs text-muted-foreground capitalize mt-0.5">{incident.status}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
