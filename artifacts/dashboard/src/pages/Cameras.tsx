import { useState } from "react";
import {
  useListCameras, useCreateCamera, useDeleteCamera, useToggleCamera, useCreateIncident,
  getListCamerasQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Power, Video, AlertTriangle, Wifi, WifiOff, Radar } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const cameraSchema = z.object({
  name: z.string().min(1, "Name required"),
  streamUrl: z.string().min(1, "URL required"),
  type: z.enum(["rtsp", "youtube", "ip", "demo"]),
  location: z.string().min(1, "Location required"),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});
type CameraForm = z.infer<typeof cameraSchema>;

const statusIcon = (status: string, active: boolean) => {
  if (!active) return <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />;
  if (status === "detecting") return <Radar className="w-3.5 h-3.5 text-red-500 animate-pulse" />;
  return <Wifi className="w-3.5 h-3.5 text-green-500" />;
};

const DEMO_URLS = [
  "https://www.youtube.com/embed/1EiC9bvVGnk",
  "https://www.youtube.com/embed/ydYDqZQpim8",
];

export default function Cameras() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [simulatingCamera, setSimulatingCamera] = useState<number | null>(null);

  const { data: cameras, isLoading } = useListCameras({ query: { refetchInterval: 5000 } });
  const createCamera = useCreateCamera();
  const deleteCamera = useDeleteCamera();
  const toggleCamera = useToggleCamera();
  const createIncident = useCreateIncident();

  const form = useForm<CameraForm>({
    resolver: zodResolver(cameraSchema),
    defaultValues: { name: "", streamUrl: "", type: "demo", location: "", latitude: 40.7128, longitude: -74.006 },
  });

  const onSubmit = async (data: CameraForm) => {
    await createCamera.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
    setShowForm(false);
    form.reset();
  };

  const handleToggle = async (id: number) => {
    await toggleCamera.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this camera?")) return;
    await deleteCamera.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
  };

  const simulateDetection = async (camera: NonNullable<typeof cameras>[0]) => {
    setSimulatingCamera(camera.id);
    try {
      await createIncident.mutateAsync({
        data: {
          cameraId: camera.id,
          latitude: camera.latitude + (Math.random() - 0.5) * 0.005,
          longitude: camera.longitude + (Math.random() - 0.5) * 0.005,
          location: camera.location,
          severity: ["low", "medium", "high", "critical"][Math.floor(Math.random() * 4)] as "low" | "medium" | "high" | "critical",
          description: "Abnormal motion detected — possible vehicle collision or sudden stop.",
        }
      });
    } finally {
      setSimulatingCamera(null);
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Camera Management</h1>
          <p className="text-sm text-muted-foreground">Manage live camera feeds and detection sources</p>
        </div>
        <button
          data-testid="add-camera-button"
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 text-sm bg-primary text-white px-3 py-2 rounded font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Camera
        </button>
      </div>

      {showForm && (
        <div className="bg-card rounded-lg border shadow-sm p-5">
          <h2 className="text-sm font-semibold mb-4">Add New Camera</h2>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Camera Name</label>
              <input
                data-testid="input-camera-name"
                {...form.register("name")}
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="Highway Cam 01"
              />
              {form.formState.errors.name && <p className="text-xs text-destructive mt-0.5">{form.formState.errors.name.message}</p>}
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <select {...form.register("type")} className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring">
                <option value="demo">Demo (YouTube)</option>
                <option value="rtsp">RTSP</option>
                <option value="ip">IP Camera</option>
                <option value="youtube">YouTube Live</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Stream URL</label>
              <input
                data-testid="input-stream-url"
                {...form.register("streamUrl")}
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="rtsp://192.168.1.100:554/stream or YouTube embed URL"
              />
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Location</label>
              <input
                {...form.register("location")}
                className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="I-95 Northbound Mile 42"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Latitude</label>
              <input {...form.register("latitude")} type="number" step="any" className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Longitude</label>
              <input {...form.register("longitude")} type="number" step="any" className="mt-1 w-full border rounded px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
            <div className="col-span-2 flex gap-2 justify-end">
              <button type="button" onClick={() => setShowForm(false)} className="text-sm px-4 py-2 rounded border hover:bg-muted transition-colors">Cancel</button>
              <button
                data-testid="submit-camera"
                type="submit"
                disabled={createCamera.isPending}
                className="text-sm px-4 py-2 rounded bg-primary text-white hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {createCamera.isPending ? "Adding..." : "Add Camera"}
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">Loading cameras...</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {cameras?.map((camera, idx) => (
            <div key={camera.id} data-testid={`camera-card-${camera.id}`} className="bg-card rounded-lg border shadow-sm overflow-hidden">
              <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                {camera.type === "demo" && camera.active ? (
                  <iframe
                    src={DEMO_URLS[idx % DEMO_URLS.length]}
                    className="absolute inset-0 w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={camera.name}
                  />
                ) : camera.active ? (
                  <div className="flex flex-col items-center gap-2 text-white/60">
                    <Video className="w-8 h-8" />
                    <span className="text-xs">{camera.type.toUpperCase()} Stream</span>
                    <span className="text-xs font-mono opacity-50 text-center px-4 truncate">{camera.streamUrl}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-white/30">
                    <WifiOff className="w-8 h-8" />
                    <span className="text-xs">Camera Offline</span>
                  </div>
                )}
                <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/60 rounded px-2 py-1">
                  {statusIcon(camera.status, camera.active)}
                  <span className="text-xs text-white capitalize">{camera.active ? camera.status : "offline"}</span>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-foreground">{camera.name}</div>
                    <div className="text-xs text-muted-foreground">{camera.location}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wide">{camera.type}</div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      data-testid={`toggle-camera-${camera.id}`}
                      onClick={() => handleToggle(camera.id)}
                      className={`p-1.5 rounded border transition-colors ${
                        camera.active
                          ? "bg-green-50 border-green-200 text-green-600 hover:bg-green-100"
                          : "bg-muted border-border text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid={`simulate-${camera.id}`}
                      onClick={() => simulateDetection(camera)}
                      disabled={simulatingCamera === camera.id || !camera.active}
                      className="p-1.5 rounded border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 disabled:opacity-40 transition-colors"
                      title="Simulate accident detection"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid={`delete-camera-${camera.id}`}
                      onClick={() => handleDelete(camera.id)}
                      className="p-1.5 rounded border border-red-200 bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {camera.active && (
                  <button
                    onClick={() => simulateDetection(camera)}
                    disabled={simulatingCamera === camera.id}
                    className="mt-3 w-full flex items-center justify-center gap-2 text-xs border border-amber-300 bg-amber-50 text-amber-700 py-1.5 rounded hover:bg-amber-100 disabled:opacity-60 transition-colors font-medium"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {simulatingCamera === camera.id ? "Simulating detection..." : "Simulate Accident Detection"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
