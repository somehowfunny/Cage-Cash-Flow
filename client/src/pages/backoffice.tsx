import { useState } from "react";
import { useParams } from "wouter";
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
  DialogDescription,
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
import type { TransactionType, TransactionWithShift } from "@shared/schema";
import {
  Plus, Pencil, Trash2, Settings2, ArrowDownLeft, ArrowUpRight,
  ClipboardList, Lock, ShieldCheck, Clock,
} from "lucide-react";

const CATEGORIES = ["cash", "credit_card", "cashless", "ticket", "credit_fill", "jeton", "inventory", "other"];

function formatDateTime(raw: string | Date | null | undefined): string {
  if (!raw) return "—";
  const d = typeof raw === "string" ? new Date(raw) : raw;
  if (isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${dd}.${mm}.${yyyy} ${hh}:${min}:${ss}`;
}

function formatAmount(amount: string | number | null | undefined): string {
  if (amount == null) return "0,00";
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function shiftStatusColor(status: string) {
  if (status === "open") return "bg-emerald-100 text-emerald-700";
  if (status === "counting") return "bg-yellow-100 text-yellow-700";
  if (status === "confirmed") return "bg-blue-100 text-blue-700";
  if (status === "closed") return "bg-slate-100 text-slate-500";
  return "bg-slate-100 text-slate-500";
}

export default function BackofficePage() {
  const params = useParams<{ cageId: string }>();
  const cageId = params.cageId || "main";
  const { t, lang } = useI18n();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"records" | "types">("records");

  // ── Transaction Records state ──────────────────────────────────────────────
  const [pendingEditTx, setPendingEditTx] = useState<TransactionWithShift | null>(null);
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminError, setAdminError] = useState("");
  const [editForm, setEditForm] = useState({ amount: "", description: "", referenceNumber: "", tableNumber: "" });

  // ── Transaction Types state ────────────────────────────────────────────────
  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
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

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: txRecords = [], isLoading: recordsLoading } = useQuery<TransactionWithShift[]>({
    queryKey: ["/api/transactions", cageId],
    queryFn: async () => {
      const res = await fetch(`/api/transactions?cageId=${cageId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load");
      return res.json();
    },
  });

  const { data: transactionTypes = [] } = useQuery<TransactionType[]>({
    queryKey: ["/api/transaction-types"],
  });

  const typeById = Object.fromEntries(transactionTypes.map((tt) => [tt.id, tt]));

  // ── Mutations ──────────────────────────────────────────────────────────────
  const verifyAdminMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      await apiRequest("POST", "/api/auth/verify", { username, password });
    },
    onSuccess: () => {
      setAdminDialogOpen(false);
      setAdminUser("");
      setAdminPass("");
      setAdminError("");
      openEditDialog(pendingEditTx!);
    },
    onError: () => {
      setAdminError(t("invalidAdminCredentials"));
    },
  });

  const updateTxMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof editForm }) => {
      await apiRequest("PATCH", `/api/transactions/${id}`, {
        amount: data.amount || undefined,
        description: data.description || undefined,
        referenceNumber: data.referenceNumber || undefined,
        tableNumber: data.tableNumber || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", cageId] });
      toast({ title: t("transactionUpdated") });
      setEditDialogOpen(false);
      setPendingEditTx(null);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await apiRequest("POST", "/api/transaction-types", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transaction-types"] });
      toast({ title: t("transactionTypeAdded") });
      resetTypeForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      await apiRequest("PATCH", `/api/transaction-types/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transaction-types"] });
      toast({ title: t("transactionTypeUpdated") });
      resetTypeForm();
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

  // ── Helpers ────────────────────────────────────────────────────────────────
  const resetTypeForm = () => {
    setFormData({ code: "", nameEn: "", nameDe: "", direction: "in", category: "cash", isActive: true, sortOrder: 0 });
    setEditingType(null);
    setTypeDialogOpen(false);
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
    setTypeDialogOpen(true);
  };

  const handleTypeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingType) {
      updateMutation.mutate({ id: editingType.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEditRecord = (tx: TransactionWithShift) => {
    setPendingEditTx(tx);
    if (tx.shiftStatus === "closed") {
      setAdminUser("");
      setAdminPass("");
      setAdminError("");
      setAdminDialogOpen(true);
    } else {
      openEditDialog(tx);
    }
  };

  const openEditDialog = (tx: TransactionWithShift) => {
    setEditForm({
      amount: tx.amount != null ? String(tx.amount) : "",
      description: tx.description || "",
      referenceNumber: tx.referenceNumber || "",
      tableNumber: tx.tableNumber || "",
    });
    setEditDialogOpen(true);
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

  // ── Render: Transaction Records tab ───────────────────────────────────────
  const renderRecordsTab = () => (
    <Card className="border border-slate-200">
      <CardHeader className="py-3 px-4 bg-gradient-to-r from-slate-50 to-slate-100/50">
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardList className="w-5 h-5 text-slate-600" />
          <span className="text-slate-800">{t("tabTransactionRecords")}</span>
          <span className="text-xs font-normal text-slate-400 ml-auto">{txRecords.length}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-44">{t("dateTimeCol")}</TableHead>
                <TableHead className="w-20">{t("shift")}</TableHead>
                <TableHead className="w-24">{t("status")}</TableHead>
                <TableHead>{t("type")}</TableHead>
                <TableHead className="w-20">{t("direction")}</TableHead>
                <TableHead className="w-32 text-right">{t("amount")}</TableHead>
                <TableHead className="w-32">{t("reference")}</TableHead>
                <TableHead className="w-16">{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recordsLoading && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-400 text-sm">
                    Loading…
                  </TableCell>
                </TableRow>
              )}
              {!recordsLoading && txRecords.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-400 text-sm">
                    {t("noTransactionRecords")}
                  </TableCell>
                </TableRow>
              )}
              {txRecords.map((tx) => {
                const txType = typeById[tx.transactionTypeId];
                const isClosed = tx.shiftStatus === "closed";
                return (
                  <TableRow
                    key={tx.id}
                    className={isClosed ? "opacity-80 bg-slate-50/40" : ""}
                    data-testid={`bo-tx-row-${tx.id}`}
                  >
                    <TableCell className="font-mono text-xs text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        {formatDateTime(tx.createdAt)}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-slate-700">
                      #{tx.shiftNumber}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${shiftStatusColor(tx.shiftStatus)}`}>
                        {tx.shiftStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium">
                        {txType ? (lang === "de" ? txType.nameDe : txType.nameEn) : `#${tx.transactionTypeId}`}
                      </span>
                    </TableCell>
                    <TableCell>
                      {tx.direction === "in" ? (
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs gap-1">
                          <ArrowDownLeft className="w-3 h-3" /> IN
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700 text-xs gap-1">
                          <ArrowUpRight className="w-3 h-3" /> OUT
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">
                      {tx.direction === "in" ? (
                        <span className="text-emerald-700">+{formatAmount(tx.amount)}</span>
                      ) : (
                        <span className="text-amber-700">−{formatAmount(tx.amount)}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {tx.referenceNumber || "—"}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditRecord(tx)}
                        data-testid={`btn-edit-tx-${tx.id}`}
                        title={isClosed ? t("closedShiftLabel") : t("editTransaction")}
                      >
                        {isClosed ? (
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Pencil className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );

  // ── Render: Transaction Types tab ──────────────────────────────────────────
  const renderTypeTable = (types: TransactionType[], direction: "in" | "out") => {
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

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Tab bar */}
      <div className="flex items-center gap-3">
        <button
          data-testid="tab-transaction-records"
          onClick={() => setActiveTab("records")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "records"
              ? "bg-slate-800 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          {t("tabTransactionRecords")}
        </button>
        <button
          data-testid="tab-transaction-types"
          onClick={() => setActiveTab("types")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "types"
              ? "bg-slate-800 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Settings2 className="w-4 h-4" />
          {t("tabTransactionTypes")}
        </button>

        {activeTab === "types" && (
          <Button
            data-testid="button-add-type"
            onClick={() => { resetTypeForm(); setTypeDialogOpen(true); }}
            className="ml-auto bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t("addNew")}
          </Button>
        )}
      </div>

      {/* Tab content */}
      {activeTab === "records" && renderRecordsTab()}
      {activeTab === "types" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {renderTypeTable(inTypes, "in")}
          {renderTypeTable(outTypes, "out")}
        </div>
      )}

      {/* ── Admin Confirm Dialog ─────────────────────────────────────────── */}
      <Dialog open={adminDialogOpen} onOpenChange={(open) => { if (!open) { setAdminDialogOpen(false); setAdminError(""); } }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              {t("adminConfirmRequired")}
            </DialogTitle>
            <DialogDescription>{t("adminConfirmDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {pendingEditTx && (
              <div className="bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-600 font-mono space-y-0.5">
                <div><span className="text-slate-400">Shift:</span> #{pendingEditTx.shiftNumber} · {pendingEditTx.shiftStatus}</div>
                <div><span className="text-slate-400">Time:</span> {formatDateTime(pendingEditTx.createdAt)}</div>
                <div><span className="text-slate-400">Amount:</span> {pendingEditTx.direction === "in" ? "+" : "−"}{formatAmount(pendingEditTx.amount)}</div>
              </div>
            )}
            <div className="space-y-2">
              <Input
                data-testid="input-admin-username"
                placeholder={t("username")}
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                autoComplete="username"
              />
              <Input
                data-testid="input-admin-password"
                type="password"
                placeholder={t("password")}
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                autoComplete="current-password"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && adminUser && adminPass) {
                    verifyAdminMutation.mutate({ username: adminUser, password: adminPass });
                  }
                }}
              />
              {adminError && (
                <p className="text-xs text-red-600 font-medium" data-testid="text-admin-error">{adminError}</p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setAdminDialogOpen(false); setAdminError(""); }}>
              {t("cancel")}
            </Button>
            <Button
              data-testid="btn-verify-admin"
              disabled={!adminUser || !adminPass || verifyAdminMutation.isPending}
              onClick={() => verifyAdminMutation.mutate({ username: adminUser, password: adminPass })}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              <ShieldCheck className="w-4 h-4 mr-2" />
              {t("verifyAndEdit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Transaction Dialog ──────────────────────────────────────── */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => { if (!open) setEditDialogOpen(false); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4" />
              {t("editTransaction")}
            </DialogTitle>
            {pendingEditTx && (
              <DialogDescription className="font-mono text-xs">
                {formatDateTime(pendingEditTx.createdAt)} · Shift #{pendingEditTx.shiftNumber}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("amount")}</label>
              <Input
                data-testid="input-edit-amount"
                type="number"
                step="0.01"
                value={editForm.amount}
                onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("reference")}</label>
              <Input
                data-testid="input-edit-reference"
                value={editForm.referenceNumber}
                onChange={(e) => setEditForm({ ...editForm, referenceNumber: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("tableNumber")}</label>
              <Input
                data-testid="input-edit-table"
                value={editForm.tableNumber}
                onChange={(e) => setEditForm({ ...editForm, tableNumber: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("description")}</label>
              <Input
                data-testid="input-edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              data-testid="btn-save-edit-tx"
              disabled={updateTxMutation.isPending}
              onClick={() => pendingEditTx && updateTxMutation.mutate({ id: pendingEditTx.id, data: editForm })}
              className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
            >
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Transaction Type Dialog ──────────────────────────────────────── */}
      <Dialog open={typeDialogOpen} onOpenChange={resetTypeForm}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingType ? t("edit") : t("add")} — {t("transactionTypes")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTypeSubmit} className="space-y-4">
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
              <Button type="button" variant="outline" onClick={resetTypeForm}>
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
