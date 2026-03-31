// src/components/layout/Sidebar.jsx
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch } from "@/app/hooks";
import { logout } from "@/features/auth/authSlice";
import { useLogoutMutation } from "@/features/auth/authApi";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList,
  DollarSign, Calendar, FileText, BookOpen,
  MessageSquare, LogOut, School, UserCheck,
  ChevronDown, X, ShieldCheck,
} from "lucide-react";
import { useState, useEffect } from "react";

const navItems = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
    permission: null,
  },
  {
    label: "Users",
    icon: ShieldCheck,
    path: "/users",
    permission: null,
    roles: ["super_admin", "admin"],
  },
  {
    label: "Academic",
    icon: School,
    permission: "academic:read",
    children: [
      { label: "Academic Years", path: "/academic/years" },
      { label: "Classes",        path: "/academic/classes" },
      { label: "Subjects",       path: "/academic/subjects" },
    ],
  },
  {
    label: "Students",
    icon: GraduationCap,
    path: "/students",
    permission: "student:read",
  },
  {
    label: "Teachers",
    icon: UserCheck,
    path: "/teachers",
    permission: "teacher:read",
  },
  {
    label: "Attendance",
    icon: ClipboardList,
    path: "/attendance",
    permission: "attendance:read",
  },
  {
    label: "Fees",
    icon: DollarSign,
    permission: "fees:read",
    children: [
      { label: "Fee Structures", path: "/fees/structures" },
      { label: "Payments",       path: "/fees" },
      { label: "Overdue",        path: "/fees/overdue" },
    ],
  },
  {
    label: "Timetable",
    icon: Calendar,
    path: "/timetable",
    permission: "timetable:read",
  },
  {
    label: "Exams",
    icon: FileText,
    path: "/exams",
    permission: "exam:read",
  },
  {
    label: "Academic",
    icon: BookOpen,
    permission: "academic:read",
    children: [
      { label: "Academic Years", path: "/academic/years" },
      { label: "Classes",        path: "/academic/classes" },
      { label: "Subjects",       path: "/academic/subjects" },
    ],
  },
  {
    label: "Communication",
    icon: MessageSquare,
    permission: "communication:read",
    children: [
      { label: "Announcements", path: "/communication/announcements" },
      { label: "Messages",      path: "/communication/messages" },
    ],
  },
  // Student / Parent portal links
  {
    label: "My Portal",
    icon: Users,
    path: "/portal/student",
    permission: null,
    roles: ["student"],
  },
  {
    label: "My Portal",
    icon: Users,
    path: "/portal/parent",
    permission: null,
    roles: ["parent"],
  },
];

// Deduplicate — remove duplicate Academic entry (appears twice above — fix below)
const FINAL_NAV = [
  { label: "Dashboard",     icon: LayoutDashboard, path: "/",       permission: null },
  { label: "Users",         icon: ShieldCheck,     path: "/users",  permission: null, roles: ["super_admin", "admin"] },
  {
    label: "Academic", icon: School, permission: "academic:read",
    children: [
      { label: "Academic Years", path: "/academic/years" },
      { label: "Classes",        path: "/academic/classes" },
      { label: "Subjects",       path: "/academic/subjects" },
    ],
  },
  { label: "Students",   icon: GraduationCap, path: "/students",   permission: "student:read" },
  { label: "Teachers",   icon: UserCheck,     path: "/teachers",   permission: "teacher:read" },
  { label: "Attendance", icon: ClipboardList, path: "/attendance", permission: "attendance:read" },
  {
    label: "Fees", icon: DollarSign, permission: "fees:read",
    children: [
      { label: "Fee Structures", path: "/fees/structures" },
      { label: "Payments",       path: "/fees" },
      { label: "Overdue",        path: "/fees/overdue" },
    ],
  },
  { label: "Timetable", icon: Calendar,  path: "/timetable", permission: "timetable:read" },
  { label: "Exams",     icon: FileText,  path: "/exams",     permission: "exam:read" },
  {
    label: "Communication", icon: MessageSquare, permission: "communication:read",
    children: [
      { label: "Announcements", path: "/communication/announcements" },
      { label: "Messages",      path: "/communication/messages" },
    ],
  },
  { label: "My Portal", icon: Users, path: "/portal/student", permission: null, roles: ["student"] },
  { label: "My Portal", icon: Users, path: "/portal/parent",  permission: null, roles: ["parent"] },
];

const NavItem = ({ item, onClose }) => {
  const { can }  = usePermission();
  const { user } = useAuth();
  const location = useLocation();

  const role = user?.role;

  // Role-gated items
  if (item.roles && !item.roles.includes(role)) return null;
  // Permission-gated items
  if (item.permission && !can(item.permission)) return null;

  const isChildActive = item.children?.some((c) => location.pathname.startsWith(c.path));
  const [open, setOpen] = useState(isChildActive);

  useEffect(() => {
    if (isChildActive) setOpen(true);
  }, [location.pathname]);

  // Dropdown
  if (item.children) {
    const visibleChildren = item.children.filter(
      (c) => !c.roles || c.roles.includes(role)
    );
    if (!visibleChildren.length) return null;

    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full flex items-center justify-between gap-3 px-3 py-2.5",
            "text-sm font-medium rounded-lg transition-all",
            isChildActive
              ? "bg-blue-50 text-blue-700"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          )}
        >
          <span className="flex items-center gap-3">
            <item.icon className="w-4 h-4 shrink-0" />
            {item.label}
          </span>
          <ChevronDown className={cn("w-3.5 h-3.5 transition-transform shrink-0", open && "rotate-180")} />
        </button>
        {open && (
          <div className="mt-1 ml-7 space-y-0.5 border-l border-gray-200 pl-3">
            {visibleChildren.map((child) => (
              <NavLink
                key={child.path}
                to={child.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "block text-sm py-2 px-2 rounded-md transition-colors",
                    isActive
                      ? "text-blue-700 font-semibold bg-blue-50"
                      : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                  )
                }
              >
                {child.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Single link
  return (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      onClick={onClose}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all",
          isActive
            ? "bg-blue-600 text-white shadow-sm"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        )
      }
    >
      <item.icon className="w-4 h-4 shrink-0" />
      {item.label}
    </NavLink>
  );
};

const Sidebar = ({ onClose }) => {
  const dispatch  = useAppDispatch();
  const navigate  = useNavigate();
  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
    try { await logoutApi().unwrap(); } catch (_) {}
    dispatch(logout());
    navigate("/login");
  };

  return (
    <aside className="w-64 h-full bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Logo + close button */}
      <div className="h-14 md:h-16 flex items-center justify-between px-5 border-b border-gray-200 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">SE</span>
          </div>
          <span className="font-bold text-gray-900 text-sm">School ERP</span>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
        {FINAL_NAV.map((item, i) => (
          <NavItem key={`${item.label}-${i}`} item={item} onClose={onClose} />
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-gray-200 shrink-0">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;