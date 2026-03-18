import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Shift, Transaction, TransactionType } from "@shared/schema";
import {
  DollarSign,
  Coins,
  CreditCard,
  Smartphone,
  Ticket,
  ArrowLeftRight,
  Package,
  CircleDollarSign,
  BarChart3,
} from "lucide-react";

const CATEGORY_ORDER = ["cash", "jeton", "credit_card", "cashless", "ticket", "credit_fill", "inventory", "other"];

const CATEGORY_META: Record<string, { icon: any; color: string }> = {
  cash:        { icon: DollarSign,      color: "text-green-600" },
  jeton:       { icon: Coins,           color: "text-yellow-600" },
  credit_card: { icon: CreditCard,      color: "text-blue-600" },
  cashless:    { icon: Smartphone,      color: "text-purple-600" },
  ticket:      { icon: Ticket,          color: "text-orange-600" },
  credit_fill: { icon: ArrowLeftRight,  color: "text-cyan-600" },
  inventory:   { icon: Package,         color: "text-slate-600" },
  other:       { icon: CircleDollarSign,color: "text-gray-600" },
};

interface SidebarSummaryProps {
  cageId: string;
}

function fmt(value: number, decimals = 2) {
  return value.toLocaleString("de-DE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex justify-between items-baseline gap-1 py-0.5">
      <span className="text-xs text-slate-400 shrink-0">{label}</span>
      <span className={`text-xs font-mono font-semibold tabular-nums text-right truncate ${className}`}>{value}</span>
    </div>
  );
}

export function SidebarSummary({ cageId }: SidebarSummaryProps) {
  const { t, lang } = useI18n();

  const { data: activeShift } = useQuery<Shift | null>({
    queryKey: ["/api/shifts/active", cageId],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/shifts/active?cageId=${cageId}`, { credentials: "include" });
        if (res.status === 404) return null;
        if (!res.ok) return null;
        return res.json();
      } catch { return null; }
    },
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions", activeShift?.id],
    enabled: !!activeShift,
    queryFn: async () => {
      if (!activeShift) return [];
      const res = await fetch(`/api/transactions?shiftId=${activeShift.id}`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: transactionTypes = [] } = useQuery<TransactionType[]>({
    queryKey: ["/api/transaction-types"],
  });

  const typeMap = new Map(transactionTypes.map((tt) => [tt.id, tt]));

  type CategoryStats = { in: number; out: number };
  const stats: Record<string, CategoryStats> = {};

  for (const tx of transactions) {
    const tt = typeMap.get(tx.transactionTypeId);
    const cat = tt?.category ?? "other";
    if (!stats[cat]) stats[cat] = { in: 0, out: 0 };
    const amount = parseFloat(tx.amount) || 0;
    if (tx.direction === "in") stats[cat].in += amount;
    else stats[cat].out += amount;
  }

  const openingCash = parseFloat(activeShift?.openingInventory ?? "0") || 0;
  const openingJeton = parseFloat((activeShift as any)?.openingJetonInventory ?? "0") || 0;

  const categoriesToShow = CATEGORY_ORDER.filter((cat) => {
    if (cat === "cash" || cat === "jeton") return true;
    return !!stats[cat];
  });

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, { en: string; de: string }> = {
      cash:        { en: t("cashFlow"), de: t("cashFlow") },
      jeton:       { en: t("jetonFlow"), de: t("jetonFlow") },
      credit_card: { en: t("creditCard"), de: t("creditCard") },
      cashless:    { en: t("cashless"), de: t("cashless") },
      ticket:      { en: t("ticket"), de: t("ticket") },
      credit_fill: { en: t("creditFill"), de: t("creditFill") },
      inventory:   { en: t("inventory"), de: t("inventory") },
      other:       { en: t("other"), de: t("other") },
    };
    return labels[cat]?.[lang] ?? cat;
  };

  if (!activeShift) {
    return (
      <div className="mx-2 mb-2 rounded-lg bg-slate-50 border border-slate-100 p-3">
        <div className="flex items-center gap-1.5 mb-1">
          <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500">{t("shiftSummary")}</span>
        </div>
        <p className="text-xs text-slate-400 leading-snug">{t("noShiftSummary")}</p>
      </div>
    );
  }

  return (
    <div className="mx-2 mb-2 flex-1 min-h-0 flex flex-col">
      <div className="flex items-center gap-1.5 mb-2 px-1">
        <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
        <span className="text-xs font-semibold text-slate-600">{t("shiftSummary")}</span>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="space-y-2 pr-1">
          {categoriesToShow.map((cat, idx) => {
            const meta = CATEGORY_META[cat] ?? CATEGORY_META.other;
            const Icon = meta.icon;
            const s = stats[cat] ?? { in: 0, out: 0 };
            const isFirst = idx > 0;

            let opening: number | null = null;
            let net: number;

            if (cat === "cash") {
              opening = openingCash;
              net = opening + s.in - s.out;
            } else if (cat === "jeton") {
              opening = openingJeton;
              net = opening + s.in - s.out;
            } else {
              net = s.in - s.out;
            }

            return (
              <div
                key={cat}
                className={`rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-2 ${isFirst ? "" : ""}`}
                data-testid={`summary-${cat}`}
              >
                <div className={`flex items-center gap-1.5 mb-1.5`}>
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.color}`} />
                  <span className={`text-xs font-bold ${meta.color}`}>{getCategoryLabel(cat)}</span>
                </div>

                {opening !== null && (
                  <Row label={t("opening")} value={fmt(opening)} className="text-slate-600" />
                )}
                {s.in > 0 && (
                  <Row label="IN" value={`+${fmt(s.in)}`} className="text-emerald-600" />
                )}
                {s.out > 0 && (
                  <Row label="OUT" value={`−${fmt(s.out)}`} className="text-red-500" />
                )}

                <div className="mt-1 pt-1 border-t border-slate-200">
                  <Row
                    label={t("net")}
                    value={fmt(net)}
                    className={net >= 0 ? "text-slate-800" : "text-red-600"}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
