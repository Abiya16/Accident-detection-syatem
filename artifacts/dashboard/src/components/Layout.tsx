import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Camera, AlertTriangle, Bell, Map, Shield,
  Activity, ChevronRight
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/map", label: "Live Map", icon: Map },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/cameras", label: "Cameras", icon: Camera },
  { href: "/alerts", label: "Alert Log", icon: Bell },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="w-60 flex-shrink-0 bg-sidebar text-sidebar-foreground flex flex-col">
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">AccidentWatch</div>
              <div className="text-xs text-sidebar-foreground/50 leading-tight">Emergency Response</div>
            </div>
          </div>
        </div>

        <div className="px-3 py-2 flex-1 overflow-y-auto">
          <div className="mt-2 space-y-0.5">
            {navItems.map(({ href, label, icon: Icon }) => {
              const isActive = href === "/" ? location === "/" : location.startsWith(href);
              return (
                <Link key={href} href={href}>
                  <div
                    data-testid={`nav-${label.toLowerCase().replace(" ", "-")}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${
                      isActive
                        ? "bg-primary text-white"
                        : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                    {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-sidebar-foreground/60">System Active</span>
            <Activity className="w-3 h-3 ml-auto text-sidebar-foreground/40" />
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
