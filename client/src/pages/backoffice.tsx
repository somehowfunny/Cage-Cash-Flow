import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TransactionType, InsertTransactionType } from "@shared/schema";
import { Plus, Pencil, Trash2, Settings2, ArrowDownLeft, ArrowUpRight } from "lucide-react";

const CATEGORIES = ["cash", "credit_card", "cashless", "ticket", "credit_fill", "jeton", "inventory", "other"];

export default function BackofficePage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<TransactionType | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    nameEn: "",
    nameDe: "",
    direction: "in" as "in" | "out",
    category: "cash",
    isActive: true,
    sortOrder: 0,
  });

  const { data: transactionTypes = [] } = useQuery<TransactionType[]>({
    queryKey: ["/api/transaction-types"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await apiRequest("POST", "/api/transaction-types", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transaction-types"] });
      toast({ title: t("transactionTypeAdded") });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      await apiRequest("PATCH", `/api/transaction-types/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transaction-types"] });
      toast({ title: t("transactionTypeUpdated") });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/transaction-types/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transaction-types"] });
      toast({ title: t("transactionTypeDeleted") });
    },
  });

  const resetForm = () => {
    setFormData({ code: "", nameEn: "", nameDe: "", direction: "in", category: "cash", isActive: true, sortOrder: 0 });
    setEditingType(null);
    setDialogOpen(false);
  };

  const openEdit = (tt: TransactionType) => {
    setEditingType(tt);
    setFormData({
      code: tt.code,
      nameEn: tt.nameEn,
      nameDe: tt.nameDe,
      direction: tt.direction as "in" | "out",
      category: tt.category,
      isActive: tt.isActive,
      sortOrder: tt.sortOrder,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingType) {
      updateMutation.mutate({ id: editingType.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      cash: t("cash"), credit_card: t("creditCard"), cashless: t("cashless"),
      ticket: t("ticket"), credit_fill: t("creditFill"), jeton: t("jeton"),
      inventory: t("inventory"), other: t("other"),
    };
    return labels[cat] || cat;
  };

  const inTypes = transactionTypes.filter((tt) => tt.direction === "in").sort((a, b) => a.sortOrder - b.sortOrder);
  const outTypes = transactionTypes.filter((tt) => tt.direction === "out").sort((a, b) => a.sortOrder - b.sortOrder);

  const renderTable = (types: TransactionType[], direction: "in" | "out") => {
    const isIn = direction === "in";
    return (
      <Card className={`border-2 ${isIn ? "border-emerald-200" : "border-amber-200"}`}>
        <CardHeader className={`py-3 px-4 ${isIn ? "bg-gradient-to-r from-emerald-50 to-emerald-100/50" : "bg-gradient-to-r from-amber-50 to-amber-100/50"}`}>
          <CardTitle className="flex items-center gap-2 text-base">
            {isIn ? <ArrowDownLeft className="w-5 h-5 text-emerald-600" /> : <ArrowUpRight className="w-5 h-5 text-amber-600" />}
            <span className={isIn ? "text-emerald-800" : "text-amber-800"}>
              {isIn ? t("transactionsIn") : t("transactionsOut")}
            </span>
            <span className="text-xs font-normal text-slate-400 ml-auto">{types.length}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">{t("code")}</TableHead>
                <TableHead>{t("name")}</TableHead>
                <TableHead>{t("category")}</TableHead>
                <TableHead className="w-16">{t("sortOrder")}</TableHead>
                <TableHead className="w-16">{t("status")}</TableHead>
                <TableHead className="w-24">{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.map((tt) => (
                <TableRow key={tt.id} className={!tt.isActive ? "opacity-50" : ""} data-testid={`bo-row-${tt.code}`}>
                  <TableCell className="font-mono text-xs font-semibold">{tt.code}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{lang === "de" ? tt.nameDe : tt.nameEn}</p>
                      <p className="text-xs text-slate-400">{lang === "de" ? tt.nameEn : tt.nameDe}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{getCategoryLabel(tt.category)}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{tt.sortOrder}</TableCell>
                  <TableCell>
                    <Badge className={`text-xs ${tt.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {tt.isActive ? t("active") : t("inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(tt)} data-testid={`btn-edit-${tt.code}`}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:text-red-700"
                        onClick={() => deleteMutation.mutate(tt.id)}
                        data-testid={`btn-delete-${tt.code}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {types.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-sm text-slate-400">
                    {t("noTransactions")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-slate-600" />
          <h2 className="text-lg font-semibold">{t("manageTypes")}</h2>
        </div>
        <Button
          data-testid="button-add-type"
          onClick={() => { resetForm(); setDialogOpen(true); }}
          className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          {t("addNew")}
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {renderTable(inTypes, "in")}
        {renderTable(outTypes, "out")}
      </div>

      <Dialog open={dialogOpen} onOpenChange={resetForm}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingType ? t("edit") : t("add")} — {t("transactionTypes")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("code")} *</label>
                <Input
                  data-testid="input-type-code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="CASH_IN"
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("direction")} *</label>
                <Select value={formData.direction} onValueChange={(v) => setFormData({ ...formData, direction: v as "in" | "out" })}>
                  <SelectTrigger data-testid="select-type-direction">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in">{t("in")} ↓</SelectItem>
                    <SelectItem value="out">{t("out")} ↑</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("nameEn")} *</label>
                <Input
                  data-testid="input-type-name-en"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  placeholder="Cash In"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("nameDe")} *</label>
                <Input
                  data-testid="input-type-name-de"
                  value={formData.nameDe}
                  onChange={(e) => setFormData({ ...formData, nameDe: e.target.value })}
                  placeholder="Bargeld Rein"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("category")} *</label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger data-testid="select-type-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{getCategoryLabel(cat)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("sortOrder")}</label>
                <Input
                  data-testid="input-type-sort"
                  type="number"
                  value={formData.sortOrder}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                data-testid="switch-type-active"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
              <label className="text-sm font-medium">{t("active")}</label>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={resetForm}>
                {t("cancel")}
              </Button>
              <Button
                data-testid="button-save-type"
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending || !formData.code || !formData.nameEn || !formData.nameDe}
                className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
              >
                {t("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
