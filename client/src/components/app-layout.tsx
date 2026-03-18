import { useState } from "react";
import { useLocation, Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/lib/auth-context";
import { LanguageToggle } from "./language-toggle";
import { SidebarSummary } from "./sidebar-summary";
import { Button } from "@/components/ui/button";
import type { Workstation } from "@shared/schema";
import {
  Landmark,
  LayoutGrid,
  Clock,
  Settings2,
  LogOut,
  User,
  ChevronLeft,
  ChevronRight,
  Home,
} from "lucide-react";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { t, lang } = useI18n();
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const cageIdMatch = location.match(/^\/cage\/([^/]+)/);
  const cageId = cageIdMatch ? cageIdMatch[1] : "main";

  const { data: workstations = [] } = useQuery<Workstation[]>({
    queryKey: ["/api/workstations", "cage"],
    queryFn: async () => {
      const res = await fetch("/api/workstations?type=cage", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const currentCage = workstations.find((ws) => ws.code === cageId);
  const cageLabel = currentCage
    ? (lang === "de" ? currentCage.nameDe : currentCage.nameEn)
    : t("cage");

  const basePath = `/cage/${cageId}`;

  const navItems = [
    { path: basePath, label: t("cage"), icon: LayoutGrid, exact: true },
    { path: `${basePath}/shifts`, label: t("shifts"), icon: Clock, exact: false },
    { path: `${basePath}/backoffice`, label: t("backoffice"), icon: Settings2, exact: false },
  ];

  const isNavActive = (path: string, exact: boolean) => {
    if (exact) return location === path;
    return location.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className={`${collapsed ? "w-16" : "w-64"} bg-white border-r border-slate-200 flex flex-col transition-all duration-200 shrink-0`}>
        <div className={`p-4 border-b border-slate-100 flex items-center shrink-0 ${collapsed ? "justify-center" : "gap-3"}`}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h1 className="font-bold text-sm text-slate-900 truncate">{cageLabel}</h1>
              <p className="text-xs text-slate-400 truncate">{t("appTitle")}</p>
            </div>
          )}
        </div>

        <nav className="p-2 space-y-1 shrink-0">
          <Link href="/">
            <div
              data-testid="nav-home"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all text-sm font-medium text-slate-400 hover:bg-slate-50 hover:text-slate-700 ${collapsed ? "justify-center" : ""}`}
            >
              <Home className="w-4.5 h-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{t("backToMain")}</span>}
            </div>
          </Link>
          <div className="h-px bg-slate-100 my-1" />
          {navItems.map((item) => {
            const isActive = isNavActive(item.path, item.exact);
            const Icon = item.icon;
            return (
              <Link key={item.path} href={item.path}>
                <div
                  data-testid={`nav-${item.path === basePath ? "cage" : item.path.split("/").pop()}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all text-sm font-medium ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  } ${collapsed ? "justify-center" : ""}`}
                >
                  <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? "text-emerald-600" : ""}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden border-t border-slate-100 pt-2">
            <SidebarSummary cageId={cageId} />
          </div>
        )}
        {collapsed && <div className="flex-1" />}

        <div className="p-2 border-t border-slate-100 space-y-2 shrink-0">
          {!collapsed && (
            <div className="px-3 py-2">
              <LanguageToggle />
            </div>
          )}
          <div className={`flex items-center gap-2 px-3 py-2 ${collapsed ? "justify-center" : ""}`}>
            <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5 text-emerald-700" />
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">{user?.username}</p>
              </div>
            )}
          </div>
          <Button
            data-testid="button-logout"
            variant="ghost"
            size="sm"
            onClick={logout}
            className={`w-full text-slate-500 hover:text-red-600 hover:bg-red-50 ${collapsed ? "px-0 justify-center" : "justify-start"}`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="ml-2">{t("logout")}</span>}
          </Button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center py-1.5 text-slate-300 hover:text-slate-500 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-auto">
        <div className="p-6 max-w-[1400px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
