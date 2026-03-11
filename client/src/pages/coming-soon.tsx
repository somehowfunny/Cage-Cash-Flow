import { useLocation } from "wouter";
import { useI18n } from "@/lib/i18n-context";
import { Button } from "@/components/ui/button";
import { Construction, ArrowLeft } from "lucide-react";

export default function ComingSoonPage() {
  const { t } = useI18n();
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
          <Construction className="w-10 h-10 text-white/40" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">{t("comingSoon")}</h1>
        <p className="text-white/50 mb-8">{t("thisModuleComingSoon")}</p>
        <Button
          data-testid="button-back-home"
          onClick={() => navigate("/")}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10 bg-transparent"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("backToMain")}
        </Button>
      </div>
    </div>
  );
}
