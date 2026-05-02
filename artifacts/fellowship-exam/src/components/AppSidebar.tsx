import { Link, useLocation } from "wouter";
import logoUrl from "@assets/seh_sav_logo_1777703794142.jpg";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardList,
  FileText,
  BarChart3,
  Stethoscope,
  LogOut,
  BookOpen,
  Building2,
  Award,
  ChevronRight,
  FormInput,
  Moon,
  Sun,
  UserCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: string[];
}

const navItems: NavItem[] = [
  { label: "Dashboard",         href: "/",                  icon: LayoutDashboard, roles: ["super_admin", "program_admin", "central_exam_coordinator", "unit_coordinator", "doctor", "student"] },
  { label: "Programs",          href: "/programs",           icon: GraduationCap,   roles: ["super_admin", "program_admin"] },
  { label: "Units",             href: "/units",              icon: Building2,        roles: ["super_admin", "program_admin", "unit_coordinator"] },
  { label: "Users",             href: "/users",              icon: Users,            roles: ["super_admin", "central_exam_coordinator"] },
  { label: "Application Forms", href: "/application-forms", icon: FormInput,        roles: ["super_admin", "program_admin", "central_exam_coordinator"] },
  { label: "Candidates",        href: "/candidates",         icon: ClipboardList,    roles: ["super_admin", "program_admin", "central_exam_coordinator", "unit_coordinator"] },
  { label: "Exams",             href: "/exams",              icon: BookOpen,         roles: ["super_admin", "program_admin", "central_exam_coordinator", "student"] },
  { label: "Interviews",        href: "/interviews",         icon: Stethoscope,      roles: ["super_admin", "program_admin", "doctor"] },
  { label: "Rankings",          href: "/rankings",           icon: BarChart3,        roles: ["super_admin", "program_admin"] },
  { label: "Allocations",       href: "/allocations",        icon: Award,            roles: ["super_admin", "program_admin"] },
  { label: "My Results",        href: "/results",            icon: FileText,         roles: ["student"] },
];

const roleLabel: Record<string, string> = {
  super_admin:              "Super Admin",
  program_admin:            "Program Admin",
  central_exam_coordinator: "Central Exam Coordinator",
  unit_coordinator:         "Unit Coordinator",
  doctor:                   "Doctor / Interviewer",
  student:                  "Candidate",
};

export default function AppSidebar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();

  if (!user) return null;

  const filtered = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-sidebar border-r border-sidebar-border">
      {/* Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="SAV" className="h-10 w-10 rounded-lg object-contain bg-white p-1 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-sidebar-foreground leading-tight truncate">Sankara Academy</p>
            <p className="text-[10px] text-sidebar-foreground/60 truncate">of Vision</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {filtered.map((item) => {
          const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer group",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}>
                <item.icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight className="h-3 w-3 opacity-70" />}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        {/* User info */}
        <div className="px-3 py-2">
          <p className="text-xs font-semibold text-sidebar-foreground truncate">{user.fullName}</p>
          <p className="text-[10px] text-sidebar-primary truncate">{roleLabel[user.role] ?? user.role}</p>
          <p className="text-[10px] text-sidebar-foreground/50 truncate">{user.email}</p>
        </div>

        {/* My Profile */}
        <Link href="/profile">
          <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
            location === "/profile"
              ? "bg-sidebar-primary text-sidebar-primary-foreground"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}>
            <UserCircle className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1">My Profile</span>
          </div>
        </Link>

        {/* Dark/Light toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground gap-2"
          onClick={toggleTheme}
        >
          {theme === "dark" ? (
            <><Sun className="h-4 w-4" /> Light Mode</>
          ) : (
            <><Moon className="h-4 w-4" /> Dark Mode</>
          )}
        </Button>

        {/* Sign out */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-sidebar-foreground/70 hover:text-red-400 hover:bg-red-400/10 gap-2"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>
    </aside>
  );
}
