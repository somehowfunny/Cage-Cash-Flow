import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/lib/auth-context";
import { LanguageToggle } from "@/components/language-toggle";
import { Button } from "@/components/ui/button";
import type { Workstation } from "@shared/schema";
import {
  Landmark,
  ConciergeBell,
  LayoutGrid,
  Layers,
  Settings2,
  LogOut,
  User,
  ChevronRight,
  Wallet,
  Crown,
  Dices,
  Cog,
  Gift,
  Monitor,
  ArrowLeft,
} from "lucide-react";

type ExpandedApp = "cage" | "table" | "setup" | null;

export default function LauncherPage() {
  const { t, lang } = useI18n();
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [expanded, setExpanded] = useState<ExpandedApp>(null);

  const { data: workstations = [] } = useQuery<Workstation[]>({
    queryKey: ["/api/workstations"],
  });

  const cageWorkstations = workstations.filter((ws) => ws.type === "cage" && ws.isActive);
  const tableWorkstations = workstations.filter((ws) => ws.type === "table" && ws.isActive);

  const getName = (ws: Workstation) => (lang === "de" ? ws.nameDe : ws.nameEn);

  const handleToggle = (app: ExpandedApp) => {
    setExpanded(expanded === app ? null : app);
  };

  const appTiles = [
    {
      id: "rezeption" as const,
      label: t("rezeption"),
      icon: ConciergeBell,
      gradient: "from-violet-500 to-violet-700",
      shadow: "shadow-violet-500/25",
      bgLight: "bg-violet-50",
      borderLight: "border-violet-200",
      textColor: "text-violet-700",
      hasSubmenu: false,
      onClick: () => navigate("/rezeption"),
    },
    {
      id: "cage" as ExpandedApp,
      label: t("cage"),
      icon: Landmark,
      gradient: "from-emerald-500 to-emerald-700",
      shadow: "shadow-emerald-500/25",
      bgLight: "bg-emerald-50",
      borderLight: "border-emerald-200",
      textColor: "text-emerald-700",
      hasSubmenu: true,
      onClick: () => handleToggle("cage"),
    },
    {
      id: "table" as ExpandedApp,
      label: t("table"),
      icon: Dices,
      gradient: "from-amber-500 to-amber-700",
      shadow: "shadow-amber-500/25",
      bgLight: "bg-amber-50",
      borderLight: "border-amber-200",
      textColor: "text-amber-700",
      hasSubmenu: true,
      onClick: () => handleToggle("table"),
    },
    {
      id: "setup" as ExpandedApp,
      label: t("setup"),
      icon: Settings2,
      gradient: "from-slate-500 to-slate-700",
      shadow: "shadow-slate-500/25",
      bgLight: "bg-slate-50",
      borderLight: "border-slate-200",
      textColor: "text-slate-700",
      hasSubmenu: true,
      onClick: () => handleToggle("setup"),
    },
  ];

  const setupItems = [
    { label: t("slotSetup"), icon: Monitor, path: "/setup/slots" },
    { label: t("tableSetup"), icon: Dices, path: "/setup/tables" },
    { label: t("cageSetup"), icon: Landmark, path: "/setup/cages" },
    { label: t("rezeptionSetup"), icon: ConciergeBell, path: "/setup/rezeption" },
    { label: t("bonusConfiguration"), icon: Gift, path: "/setup/bonus" },
  ];

  const renderSubmenuItems = (app: ExpandedApp) => {
    if (app === "cage") {
      return cageWorkstations.map((ws) => ({
        label: getName(ws),
        icon: ws.code === "main-cage" ? Crown : ws.code === "petty-cash" ? Wallet : Landmark,
        path: `/cage/${ws.code}`,
      }));
    }
    if (app === "table") {
      return tableWorkstations.map((ws) => ({
        label: getName(ws),
        icon: Dices,
        path: `/table/${ws.code}`,
      }));
    }
    if (app === "setup") {
      return setupItems;
    }
    return [];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">{t("systemTitle")}</h1>
            <p className="text-xs text-white/40">{t("selectApplication")}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <LanguageToggle />
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span className="text-sm font-medium text-white/80">{user?.username}</span>
          </div>
          <Button
            data-testid="button-launcher-logout"
            variant="ghost"
            size="sm"
            onClick={logout}
            className="text-white/50 hover:text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-4xl">
          {expanded === null ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {appTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    data-testid={`tile-${tile.id}`}
                    onClick={tile.onClick}
                    className="group relative flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-8 transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:scale-[1.03] active:scale-[0.98]"
                  >
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${tile.gradient} flex items-center justify-center shadow-xl ${tile.shadow} mb-4 transition-transform duration-300 group-hover:scale-110`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <span className="text-base font-semibold text-white tracking-tight">{tile.label}</span>
                    {tile.hasSubmenu && (
                      <ChevronRight className="w-4 h-4 text-white/30 absolute top-3 right-3 transition-transform group-hover:translate-x-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              <button
                data-testid="button-back-to-launcher"
                onClick={() => setExpanded(null)}
                className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm font-medium"
              >
                <ArrowLeft className="w-4 h-4" />
                {t("backToMain")}
              </button>

              <div className="flex items-center gap-3 mb-2">
                {(() => {
                  const tile = appTiles.find((a) => a.id === expanded);
                  if (!tile) return null;
                  const Icon = tile.icon;
                  return (
                    <>
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tile.gradient} flex items-center justify-center shadow-lg ${tile.shadow}`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-white">{tile.label}</h2>
                    </>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {renderSubmenuItems(expanded).map((item) => {
                  const Icon = item.icon;
                  const tile = appTiles.find((a) => a.id === expanded);
                  return (
                    <button
                      key={item.path}
                      data-testid={`submenu-${item.path.replace(/\//g, "-").slice(1)}`}
                      onClick={() => navigate(item.path)}
                      className={`group relative flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm px-5 py-4 transition-all duration-200 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] text-left`}
                    >
                      <div className={`w-11 h-11 rounded-lg bg-gradient-to-br ${tile?.gradient || "from-slate-500 to-slate-700"} flex items-center justify-center shadow-md ${tile?.shadow || ""} shrink-0 transition-transform group-hover:scale-105`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold text-white text-sm">{item.label}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/20 ml-auto group-hover:text-white/40 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="px-6 py-3 border-t border-white/5 text-center">
        <p className="text-xs text-white/20">Casino Management System</p>
      </footer>
    </div>
  );
}
