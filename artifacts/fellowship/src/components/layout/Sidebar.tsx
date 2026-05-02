import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  MapPin, 
  FileText, 
  Award, 
  LogOut,
  GraduationCap,
  ClipboardList,
  Activity,
  ListOrdered
} from "lucide-react";
import { ModeToggle } from "@/components/ModeToggle";

export function Sidebar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  const role = user.role;

  const links = [];

  if (role === "admin") {
    links.push(
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/programs", label: "Programs", icon: BookOpen },
      { href: "/specialities", label: "Specialities", icon: Award },
      { href: "/units", label: "Units", icon: MapPin },
      { href: "/exams", label: "Exams", icon: FileText },
      { href: "/candidates", label: "Candidates", icon: Users },
      { href: "/rankings", label: "Rankings", icon: ListOrdered },
      { href: "/seat-matrix", label: "Seat Matrix", icon: ClipboardList },
      { href: "/allocations", label: "Allocations", icon: ClipboardList },
      { href: "/panels", label: "Panels", icon: Activity },
      { href: "/staff", label: "Staff Users", icon: Users }
    );
  } else if (role === "exam_coordinator") {
    links.push(
      { href: "/coordinator", label: "Coordinator Home", icon: LayoutDashboard },
      { href: "/panels", label: "Panels", icon: Activity },
      { href: "/seat-matrix", label: "Seat Matrix", icon: ClipboardList },
      { href: "/rankings", label: "Rankings", icon: ListOrdered }
    );
  } else if (role === "unit_coordinator") {
    links.push(
      { href: "/units", label: "Unit Management", icon: MapPin }
    );
  } else if (role === "doctor") {
    links.push(
      { href: "/doctor", label: "Interviews", icon: Activity }
    );
  }

  links.push({ href: "/profile", label: "My Profile", icon: Users });

  return (
    <aside className="w-64 border-r bg-card flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-2">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href || location.startsWith(link.href + "/");
            return (
              <Link key={link.href} href={link.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium cursor-pointer transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t flex flex-col gap-2">
        <div className="px-2">
          <p className="text-sm font-medium truncate">Hello, {(user as any).name || user.email.split('@')[0]}</p>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 justify-start text-destructive" onClick={logout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
          <div className="flex-none">
            <ModeToggle />
          </div>
        </div>
      </div>
    </aside>
  );
}
