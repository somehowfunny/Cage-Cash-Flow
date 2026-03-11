import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n-context";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { AppLayout } from "@/components/app-layout";
import LoginPage from "@/pages/login";
import LauncherPage from "@/pages/launcher";
import CagePage from "@/pages/cage";
import ShiftsPage from "@/pages/shifts";
import BackofficePage from "@/pages/backoffice";
import ComingSoonPage from "@/pages/coming-soon";
import SetupWorkstationsPage from "@/pages/setup-workstations";
import NotFound from "@/pages/not-found";

function CageApp() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/cage/:cageId" component={CagePage} />
        <Route path="/cage/:cageId/shifts" component={ShiftsPage} />
        <Route path="/cage/:cageId/backoffice" component={BackofficePage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function AuthenticatedRoutes() {
  return (
    <Switch>
      <Route path="/" component={LauncherPage} />
      <Route path="/rezeption" component={ComingSoonPage} />
      <Route path="/cage/:cageId/shifts" component={CageApp} />
      <Route path="/cage/:cageId/backoffice" component={CageApp} />
      <Route path="/cage/:cageId" component={CageApp} />
      <Route path="/table/:tableId" component={ComingSoonPage} />
      <Route path="/setup/slots" component={ComingSoonPage} />
      <Route path="/setup/tables">
        {() => <SetupWorkstationsPage filterType="table" />}
      </Route>
      <Route path="/setup/cages">
        {() => <SetupWorkstationsPage filterType="cage" />}
      </Route>
      <Route path="/setup/rezeption" component={ComingSoonPage} />
      <Route path="/setup/bonus" component={ComingSoonPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          <p className="text-white/60 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <AuthenticatedRoutes />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <I18nProvider>
          <AuthProvider>
            <Toaster />
            <AppContent />
          </AuthProvider>
        </I18nProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
