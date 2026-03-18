import { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DollarSign,
  CreditCard,
  Smartphone,
  Ticket,
  ArrowLeftRight,
  Coins,
  Package,
  CircleDollarSign,
  ArrowRight,
  CheckCircle2,
  Lock,
} from "lucide-react";
import type { TransactionType } from "@shared/schema";

// ── Locked pair rules ───────────────────────────────────────────────────────
// Key = primary transaction code → Value = the ONLY valid counter code
const LOCKED_COUNTER: Record<string, string> = {
  FILL_FROM_MAIN:   "CREDIT_TO_MAIN",
  CREDIT_TO_MAIN:   "FILL_FROM_MAIN",
  CREDIT_FROM_MAIN: "FILL_TO_MAIN",
  FILL_TO_MAIN:     "CREDIT_FROM_MAIN",
  FILL_FROM_CAGE:   "CREDIT_TO_CAGE",
  CREDIT_TO_CAGE:   "FILL_FROM_CAGE",
  CREDIT_FROM_CAGE: "FILL_TO_CAGE",
  FILL_TO_CAGE:     "CREDIT_FROM_CAGE",
  FILL_TO_TABLE:    "CREDIT_FROM_TABLE",
  CREDIT_FROM_TABLE:"FILL_TO_TABLE",
};

// Types that are always PRIMARY — never valid as a counter-transaction
const NOT_COUNTER_CODES = new Set([
  "CASH_IN",
  "JACKPOT_PAID",
  "HANDPAY_PAID",
  "SHORT_PAY",
]);

// ── Category visuals ─────────────────────────────────────────────────────────
const categoryIcons: Record<string, any> = {
  cash:        DollarSign,
  credit_card: CreditCard,
  cashless:    Smartphone,
  ticket:      Ticket,
  credit_fill: ArrowLeftRight,
  jeton:       Coins,
  inventory:   Package,
  other:       CircleDollarSign,
};

const categoryColors: Record<string, string> = {
  cash:        "bg-green-50 text-green-700 border-green-200 hover:bg-green-100",
  credit_card: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
  cashless:    "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100",
  ticket:      "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100",
  credit_fill: "bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100",
  jeton:       "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100",
  inventory:   "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
  other:       "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100",
};

const selectedColors: Record<string, string> = {
  cash:        "bg-green-600 text-white border-green-700 ring-2 ring-green-400",
  credit_card: "bg-blue-600 text-white border-blue-700 ring-2 ring-blue-400",
  cashless:    "bg-purple-600 text-white border-purple-700 ring-2 ring-purple-400",
  ticket:      "bg-orange-600 text-white border-orange-700 ring-2 ring-orange-400",
  credit_fill: "bg-cyan-600 text-white border-cyan-700 ring-2 ring-cyan-400",
  jeton:       "bg-yellow-600 text-white border-yellow-700 ring-2 ring-yellow-400",
  inventory:   "bg-slate-600 text-white border-slate-700 ring-2 ring-slate-400",
  other:       "bg-gray-600 text-white border-gray-700 ring-2 ring-gray-400",
};

export interface PairedTransactionData {
  amount: string;
  description: string;
  tableNumber: string;
  referenceNumber: string;
  counterType: TransactionType;
}

interface TransactionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: PairedTransactionData) => void;
  transactionType: TransactionType | null;
  counterTypes: TransactionType[];
  isPending: boolean;
}

export function TransactionDialog({
  open,
  onClose,
  onSubmit,
  transactionType,
  counterTypes,
  isPending,
}: TransactionDialogProps) {
  const { t, lang } = useI18n();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [selectedCounter, setSelectedCounter] = useState<TransactionType | null>(null);

  // Compute effective counter types:
  // 1. Remove types that can never be a counter
  // 2. If primary has a locked pair, show only that one type
  const lockedCounterCode = transactionType ? LOCKED_COUNTER[transactionType.code] : undefined;
  const isLocked = !!lockedCounterCode;

  const effectiveCounterTypes = counterTypes.filter((ct) => {
    if (NOT_COUNTER_CODES.has(ct.code)) return false;
    if (lockedCounterCode) return ct.code === lockedCounterCode;
    return true;
  });

  // Auto-select the locked counter type whenever the primary type or dialog open state changes
  useEffect(() => {
    if (!open || !transactionType) {
      setSelectedCounter(null);
      return;
    }
    if (lockedCounterCode) {
      const auto = counterTypes.find((ct) => ct.code === lockedCounterCode) ?? null;
      setSelectedCounter(auto);
    } else {
      setSelectedCounter(null);
    }
  }, [open, transactionType?.code]);

  const reset = () => {
    setAmount("");
    setDescription("");
    setTableNumber("");
    setReferenceNumber("");
    setSelectedCounter(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0 || !selectedCounter) return;
    onSubmit({ amount, description, tableNumber, referenceNumber, counterType: selectedCounter });
    reset();
  };

  if (!transactionType) return null;

  const primaryName = lang === "de" ? transactionType.nameDe : transactionType.nameEn;
  const getCounterName = (tt: TransactionType) => lang === "de" ? tt.nameDe : tt.nameEn;

  const isInbound = transactionType.direction === "in";
  const isJetonOrTable = transactionType.category === "jeton" || transactionType.category === "credit_fill";

  const primaryBadgeClass = isInbound ? "bg-emerald-600 text-white" : "bg-amber-600 text-white";
  const counterBadgeClass = isInbound ? "bg-amber-600 text-white" : "bg-emerald-600 text-white";

  const canSubmit = !!selectedCounter && !!amount && parseFloat(amount) > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base flex-wrap">
            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${primaryBadgeClass}`}>
              {isInbound ? t("in") : t("out")}
            </span>
            <span className="font-semibold">{primaryName}</span>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
            {selectedCounter ? (
              <span className="flex items-center gap-1.5">
                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${counterBadgeClass}`}>
                  {isInbound ? t("out") : t("in")}
                </span>
                <span className="font-semibold text-sm">{getCounterName(selectedCounter)}</span>
                {isLocked && <Lock className="w-3.5 h-3.5 text-amber-500" />}
              </span>
            ) : (
              <span className="text-muted-foreground text-sm italic">{t("selectCounterTransaction")}</span>
            )}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("primaryTransaction")}: {primaryName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold">{t("amount")} *</label>
            <Input
              data-testid="input-tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="text-xl font-mono h-12 tabular-nums"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className={`text-sm font-semibold ${!isLocked ? "text-destructive" : "text-slate-700"}`}>
                {t("counterTransaction")} *
              </label>
              {isLocked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium">
                  <Lock className="w-3 h-3" />
                  {t("lockedPair")}
                </span>
              )}
              {!isLocked && selectedCounter && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </div>

            {!isLocked && (
              <p className="text-xs text-muted-foreground">{t("selectCounterTransaction")}</p>
            )}

            <div className={`grid grid-cols-2 gap-2 ${isLocked ? "" : "max-h-52 overflow-y-auto pr-1"}`}>
              {effectiveCounterTypes.length === 0 ? (
                <p className="col-span-2 text-sm text-muted-foreground italic py-2">—</p>
              ) : effectiveCounterTypes.map((ct) => {
                const Icon = categoryIcons[ct.category] || CircleDollarSign;
                const isSelected = selectedCounter?.id === ct.id;
                const colorClass = isSelected
                  ? selectedColors[ct.category] || selectedColors.other
                  : categoryColors[ct.category] || categoryColors.other;

                return (
                  <button
                    key={ct.id}
                    type="button"
                    data-testid={`btn-counter-${ct.code}`}
                    onClick={() => !isLocked && setSelectedCounter(ct)}
                    disabled={isLocked}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all text-left ${colorClass} ${isLocked ? "cursor-default opacity-90" : ""}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isSelected ? "bg-white/20" : "bg-white/60"} shadow-sm`}>
                      {isLocked && isSelected ? <Lock className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-xs leading-tight truncate">{getCounterName(ct)}</p>
                      <p className={`text-xs mt-0.5 truncate ${isSelected ? "opacity-70" : "opacity-50"}`}>{ct.code}</p>
                    </div>
                    {isSelected && !isLocked && (
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0 opacity-90" />
                    )}
                    {isSelected && isLocked && (
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0 opacity-90" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {isJetonOrTable && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t("tableNumber")}</label>
                <Input
                  data-testid="input-tx-table"
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder={t("tableNumber")}
                />
              </div>
            )}
            <div className={`space-y-1.5 ${isJetonOrTable ? "" : "col-span-2"}`}>
              <label className="text-sm font-medium">{t("referenceNumber")}</label>
              <Input
                data-testid="input-tx-reference"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={t("referenceNumber")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">{t("description")}</label>
            <Textarea
              data-testid="input-tx-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("description")}
              rows={2}
            />
          </div>

          <DialogFooter className="gap-2 pt-1">
            <Button type="button" variant="outline" onClick={handleClose} data-testid="button-tx-cancel">
              {t("cancel")}
            </Button>
            <Button
              data-testid="button-tx-submit"
              type="submit"
              disabled={isPending || !canSubmit}
              className={`min-w-32 ${isInbound ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"} text-white`}
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("submit")}...
                </span>
              ) : !selectedCounter ? (
                <span className="opacity-70 text-sm">{t("counterTransactionRequired")}</span>
              ) : (
                t("submit")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
