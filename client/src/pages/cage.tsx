import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/lib/auth-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { TransactionDialog, type PairedTransactionData } from "@/components/transaction-dialog";
import type { TransactionType, Transaction, Shift } from "@shared/schema";
import {
  ArrowDownLeft,
  ArrowUpRight,
  DollarSign,
  CreditCard,
  Smartphone,
  Ticket,
  ArrowLeftRight,
  CircleDollarSign,
  Coins,
  Package,
  Clock,
  TrendingUp,
  TrendingDown,
  Scale,
} from "lucide-react";

const categoryIcons: Record<string, any> = {
  cash: DollarSign,
  credit_card: CreditCard,
  cashless: Smartphone,
  ticket: Ticket,
  credit_fill: ArrowLeftRight,
  jeton: Coins,
  inventory: Package,
  other: CircleDollarSign,
};

const categoryColors: Record<string, string> = {
  cash: "bg-green-50 text-green-700 border-green-200",
  credit_card: "bg-blue-50 text-blue-700 border-blue-200",
  cashless: "bg-purple-50 text-purple-700 border-purple-200",
  ticket: "bg-orange-50 text-orange-700 border-orange-200",
  credit_fill: "bg-cyan-50 text-cyan-700 border-cyan-200",
  jeton: "bg-yellow-50 text-yellow-700 border-yellow-200",
  inventory: "bg-slate-50 text-slate-700 border-slate-200",
  other: "bg-gray-50 text-gray-700 border-gray-200",
};

export default function CagePage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const params = useParams<{ cageId: string }>();
  const cageId = params.cageId || "main";
  const [selectedType, setSelectedType] = useState<TransactionType | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: transactionTypes = [] } = useQuery<TransactionType[]>({
    queryKey: ["/api/transaction-types"],
  });

  const { data: activeShift } = useQuery<Shift | null>({
    queryKey: ["/api/shifts/active", cageId],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/shifts/active?cageId=${cageId}`, { credentials: "include" });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      } catch {
        return null;
      }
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

  const createTransaction = useMutation({
    mutationFn: async (data: {
      primaryTypeId: number;
      primaryDirection: string;
      counterTypeId: number;
      counterDirection: string;
      amount: string;
      description: string;
      tableNumber: string;
      referenceNumber: string;
    }) => {
      const sharedFields = {
        shiftId: activeShift!.id,
        amount: data.amount,
        description: data.description || null,
        tableNumber: data.tableNumber || null,
        referenceNumber: data.referenceNumber || null,
        performedBy: user!.id,
      };
      await apiRequest("POST", "/api/transactions", {
        ...sharedFields,
        transactionTypeId: data.primaryTypeId,
        direction: data.primaryDirection,
      });
      await apiRequest("POST", "/api/transactions", {
        ...sharedFields,
        transactionTypeId: data.counterTypeId,
        direction: data.counterDirection,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active", cageId] });
      toast({ title: t("pairSavedSuccess") });
      setDialogOpen(false);
    },
  });

  const inTypes = transactionTypes
    .filter((tt) => tt.direction === "in" && tt.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const outTypes = transactionTypes
    .filter((tt) => tt.direction === "out" && tt.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const totalIn = transactions
    .filter((tx) => tx.direction === "in")
    .reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

  const totalOut = transactions
    .filter((tx) => tx.direction === "out")
    .reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

  const balance = totalIn - totalOut;

  const handleTransactionClick = (tt: TransactionType) => {
    if (!activeShift) {
      toast({ variant: "destructive", title: t("noActiveShift") });
      return;
    }
    setSelectedType(tt);
    setDialogOpen(true);
  };

  const handleTransactionSubmit = (data: PairedTransactionData) => {
    if (!selectedType) return;
    createTransaction.mutate({
      primaryTypeId: selectedType.id,
      primaryDirection: selectedType.direction,
      counterTypeId: data.counterType.id,
      counterDirection: data.counterType.direction,
      amount: data.amount,
      description: data.description,
      tableNumber: data.tableNumber,
      referenceNumber: data.referenceNumber,
    });
  };

  const getTypeName = (tt: TransactionType) => lang === "de" ? tt.nameDe : tt.nameEn;

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      cash: t("cash"),
      credit_card: t("creditCard"),
      cashless: t("cashless"),
      ticket: t("ticket"),
      credit_fill: t("creditFill"),
      jeton: t("jeton"),
      inventory: t("inventory"),
      other: t("other"),
    };
    return labels[cat] || cat;
  };

  const groupByCategory = (types: TransactionType[]) => {
    const groups: Record<string, TransactionType[]> = {};
    types.forEach((tt) => {
      if (!groups[tt.category]) groups[tt.category] = [];
      groups[tt.category].push(tt);
    });
    return groups;
  };

  const renderTransactionButton = (tt: TransactionType) => {
    const Icon = categoryIcons[tt.category] || CircleDollarSign;
    const colorClass = categoryColors[tt.category] || categoryColors.other;

    return (
      <button
        key={tt.id}
        data-testid={`btn-tx-${tt.code}`}
        onClick={() => handleTransactionClick(tt)}
        disabled={!activeShift}
        className={`w-full text-left px-4 py-3 rounded-xl border transition-all hover:shadow-md hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed ${colorClass}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/60 shadow-sm">
            <Icon className="w-4.5 h-4.5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{getTypeName(tt)}</p>
            <p className="text-xs opacity-60 mt-0.5">{tt.code}</p>
          </div>
        </div>
      </button>
    );
  };

  const renderTransactionColumn = (types: TransactionType[], direction: "in" | "out") => {
    const groups = groupByCategory(types);
    const isIn = direction === "in";

    return (
      <Card className={`flex-1 border-2 ${isIn ? "border-emerald-200" : "border-amber-200"} overflow-hidden`}>
        <CardHeader className={`py-3 px-4 ${isIn ? "bg-gradient-to-r from-emerald-50 to-emerald-100/50" : "bg-gradient-to-r from-amber-50 to-amber-100/50"}`}>
          <CardTitle className="flex items-center gap-2 text-base">
            {isIn ? (
              <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
            ) : (
              <ArrowUpRight className="w-5 h-5 text-amber-600" />
            )}
            <span className={isIn ? "text-emerald-800" : "text-amber-800"}>
              {isIn ? t("transactionsIn") : t("transactionsOut")}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-320px)]">
            <div className="p-4 space-y-4">
              {Object.entries(groups).map(([category, items]) => (
                <div key={category}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {getCategoryLabel(category)}
                    </span>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>
                  <div className="space-y-2">
                    {items.map(renderTransactionButton)}
                  </div>
                </div>
              ))}
              {types.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-sm">
                  {t("noTransactions")}
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    );
  };

  const locale = lang === "de" ? "de-DE" : "en-US";

  const getTransactionTypeName = (typeId: number) => {
    const tt = transactionTypes.find((t) => t.id === typeId);
    if (!tt) return "Unknown";
    return lang === "de" ? tt.nameDe : tt.nameEn;
  };

  const formatNumber = (num: number) => num.toLocaleString(locale, { minimumFractionDigits: 2 });

  return (
    <div className="h-full flex flex-col">
      <div className="grid grid-cols-3 gap-4 mb-4">
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-emerald-600 uppercase tracking-wider">{t("totalIn")}</p>
                <p className="text-xl font-bold text-emerald-700 font-mono mt-0.5">{formatNumber(totalIn)}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-emerald-300" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">{t("totalOut")}</p>
                <p className="text-xl font-bold text-amber-700 font-mono mt-0.5">{formatNumber(totalOut)}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-amber-300" />
            </div>
          </CardContent>
        </Card>
        <Card className={`${balance >= 0 ? "border-blue-200 bg-blue-50/50" : "border-red-200 bg-red-50/50"}`}>
          <CardContent className="py-3 px-4">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-medium uppercase tracking-wider ${balance >= 0 ? "text-blue-600" : "text-red-600"}`}>{t("balance")}</p>
                <p className={`text-xl font-bold font-mono mt-0.5 ${balance >= 0 ? "text-blue-700" : "text-red-700"}`}>{formatNumber(balance)}</p>
              </div>
              <Scale className={`w-8 h-8 ${balance >= 0 ? "text-blue-300" : "text-red-300"}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {!activeShift && (
        <Card className="mb-4 border-amber-300 bg-amber-50">
          <CardContent className="py-3 px-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-600" />
            <p className="text-sm text-amber-800 font-medium">{t("noActiveShift")}</p>
          </CardContent>
        </Card>
      )}

      <div className="flex-1 flex gap-4 min-h-0">
        {renderTransactionColumn(inTypes, "in")}
        {renderTransactionColumn(outTypes, "out")}
      </div>

      {transactions.length > 0 && (
        <Card className="mt-4">
          <CardHeader className="py-2 px-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {t("recentTransactions")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="max-h-48">
              <div className="divide-y">
                {transactions
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .slice(0, 10)
                  .map((tx) => (
                    <div key={tx.id} className="px-4 py-2 flex items-center gap-3 text-sm" data-testid={`tx-row-${tx.id}`}>
                      <Badge variant={tx.direction === "in" ? "default" : "secondary"} className={`text-xs ${tx.direction === "in" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {tx.direction === "in" ? t("in") : t("out")}
                      </Badge>
                      <span className="flex-1 font-medium truncate">{getTransactionTypeName(tx.transactionTypeId)}</span>
                      {tx.tableNumber && (
                        <span className="text-xs text-slate-400">#{tx.tableNumber}</span>
                      )}
                      <span className={`font-mono font-semibold ${tx.direction === "in" ? "text-emerald-600" : "text-amber-600"}`}>
                        {tx.direction === "in" ? "+" : "-"}{formatNumber(parseFloat(tx.amount))}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(tx.createdAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <TransactionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleTransactionSubmit}
        transactionType={selectedType}
        counterTypes={selectedType?.direction === "in" ? outTypes : inTypes}
        isPending={createTransaction.isPending}
      />
    </div>
  );
}
