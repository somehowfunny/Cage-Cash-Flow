import { useState } from "react";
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
} from "@/components/ui/dialog";
import type { TransactionType } from "@shared/schema";

interface TransactionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { amount: string; description: string; tableNumber: string; referenceNumber: string }) => void;
  transactionType: TransactionType | null;
  isPending: boolean;
}

export function TransactionDialog({ open, onClose, onSubmit, transactionType, isPending }: TransactionDialogProps) {
  const { t, lang } = useI18n();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;
    onSubmit({ amount, description, tableNumber, referenceNumber });
    setAmount("");
    setDescription("");
    setTableNumber("");
    setReferenceNumber("");
  };

  const handleClose = () => {
    setAmount("");
    setDescription("");
    setTableNumber("");
    setReferenceNumber("");
    onClose();
  };

  if (!transactionType) return null;

  const typeName = lang === "de" ? transactionType.nameDe : transactionType.nameEn;
  const isJetonOrTable = transactionType.category === "jeton" || transactionType.category === "credit_fill";
  const directionColor = transactionType.direction === "in"
    ? "from-emerald-500 to-emerald-700"
    : "from-amber-500 to-amber-700";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold text-white bg-gradient-to-r ${directionColor}`}>
              {transactionType.direction === "in" ? t("in") : t("out")}
            </span>
            <span>{typeName}</span>
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("amount")} *</label>
            <Input
              data-testid="input-tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="text-lg font-mono h-12"
              autoFocus
            />
          </div>

          {isJetonOrTable && (
            <div className="space-y-2">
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

          <div className="space-y-2">
            <label className="text-sm font-medium">{t("referenceNumber")}</label>
            <Input
              data-testid="input-tx-reference"
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder={t("referenceNumber")}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t("description")}</label>
            <Textarea
              data-testid="input-tx-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("description")}
              rows={2}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleClose} data-testid="button-tx-cancel">
              {t("cancel")}
            </Button>
            <Button
              data-testid="button-tx-submit"
              type="submit"
              disabled={isPending || !amount || parseFloat(amount) <= 0}
              className={`bg-gradient-to-r ${directionColor} text-white`}
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("submit")}...
                </span>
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
