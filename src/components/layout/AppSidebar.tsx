import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, Pill, Brain, BarChart3,
  Settings, LogOut, Stethoscope, Heart, UserCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface NavItem {
  label: string;
  icon: React.ElementType;
  path: string;
  roles: string[];
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard", roles: ["admin", "doctor", "receptionist", "patient"] },
  { label: "Patients", icon: Users, path: "/patients", roles: ["admin", "doctor", "receptionist"] },
  { label: "Appointments", icon: CalendarDays, path: "/appointments", roles: ["admin", "doctor", "receptionist", "patient"] },
  { label: "Prescriptions", icon: Pill, path: "/prescriptions", roles: ["admin", "doctor", "patient"] },
  { label: "AI Diagnosis", icon: Brain, path: "/diagnosis", roles: ["admin", "doctor"] },
  { label: "Analytics", icon: BarChart3, path: "/analytics", roles: ["admin", "doctor"] },
  { label: "Profile", icon: UserCircle, path: "/profile", roles: ["admin", "doctor", "receptionist", "patient"] },
];

const AppSidebar = () => {
  const { role, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const filtered = navItems.filter((item) => role && item.roles.includes(role));

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      {/* Brand */}
      <div className="flex items-center gap-2 px-6 py-5">
        <div className="flex items-center gap-1.5 text-sidebar-primary">
          <Stethoscope className="h-7 w-7" />
        </div>
        <span className="text-lg font-bold tracking-tight text-sidebar-foreground">Clinic Management</span>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* User info */}
      <div className="px-4 py-3">
        <p className="truncate text-sm font-medium">{profile?.full_name || "User"}</p>
        <p className="truncate text-xs text-sidebar-foreground/60 capitalize">{role}</p>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Nav */}
      <ScrollArea className="flex-1 px-3 py-2">
        <nav className="space-y-1">
          {filtered.map((item) => {
            const active = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      <Separator className="bg-sidebar-border" />

      {/* Logout */}
      <div className="p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => signOut().then(() => navigate("/auth"))}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
};

export default AppSidebar;
