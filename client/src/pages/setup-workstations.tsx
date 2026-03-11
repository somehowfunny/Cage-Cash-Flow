import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { LanguageToggle } from "@/components/language-toggle";
import { useAuth } from "@/lib/auth-context";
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
import type { Workstation } from "@shared/schema";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  Landmark,
  Dices,
  Monitor,
  User,
  LogOut,
  Settings2,
} from "lucide-react";

interface SetupWorkstationsPageProps {
  filterType?: string;
}

export default function SetupWorkstationsPage({ filterType }: SetupWorkstationsPageProps) {
  const { t, lang } = useI18n();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Workstation | null>(null);
  const [formData, setFormData] = useState({
    type: filterType || "cage",
    code: "",
    nameEn: "",
    nameDe: "",
    isActive: true,
    sortOrder: 0,
  });

  const queryUrl = filterType ? `/api/workstations?type=${filterType}` : "/api/workstations";
  const { data: workstationList = [] } = useQuery<Workstation[]>({
    queryKey: ["/api/workstations", filterType],
    queryFn: async () => {
      const res = await fetch(queryUrl, { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      await apiRequest("POST", "/api/workstations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workstations"] });
      toast({ title: t("workstationSaved") });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: typeof formData }) => {
      await apiRequest("PATCH", `/api/workstations/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workstations"] });
      toast({ title: t("workstationSaved") });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/workstations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workstations"] });
      toast({ title: t("workstationDeleted") });
    },
  });

  const resetForm = () => {
    setFormData({ type: filterType || "cage", code: "", nameEn: "", nameDe: "", isActive: true, sortOrder: 0 });
    setEditing(null);
    setDialogOpen(false);
  };

  const openEdit = (ws: Workstation) => {
    setEditing(ws);
    setFormData({
      type: ws.type,
      code: ws.code,
      nameEn: ws.nameEn,
      nameDe: ws.nameDe,
      isActive: ws.isActive,
      sortOrder: ws.sortOrder,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "cage": return t("cage");
      case "table": return t("table");
      case "slot": return "Slot";
      default: return type;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "cage": return Landmark;
      case "table": return Dices;
      case "slot": return Monitor;
      default: return Settings2;
    }
  };

  const pageTitle = filterType
    ? `${getTypeLabel(filterType)} ${t("setup")}`
    : t("manageWorkstations");

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            data-testid="button-back-setup"
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("backToMain")}
          </button>
          <div className="w-px h-6 bg-slate-200" />
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-slate-600" />
            <h1 className="text-lg font-bold text-slate-900">{pageTitle}</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <LanguageToggle />
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-emerald-700" />
            </div>
            <span className="text-sm font-medium text-slate-700">{user?.username}</span>
          </div>
          <Button data-testid="button-setup-logout" variant="ghost" size="sm" onClick={logout} className="text-slate-500 hover:text-red-600">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-[1200px] mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-slate-500">{workstationList.length} {t("workstations")}</p>
          <Button
            data-testid="button-add-workstation"
            onClick={() => { resetForm(); setDialogOpen(true); }}
            className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t("addNew")}
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16" />
                  <TableHead>{t("code")}</TableHead>
                  <TableHead>{t("name")}</TableHead>
                  {!filterType && <TableHead>{t("type")}</TableHead>}
                  <TableHead className="w-16">{t("sortOrder")}</TableHead>
                  <TableHead className="w-16">{t("status")}</TableHead>
                  <TableHead className="w-24">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workstationList
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((ws) => {
                    const TypeIcon = getTypeIcon(ws.type);
                    return (
                      <TableRow key={ws.id} className={!ws.isActive ? "opacity-50" : ""} data-testid={`ws-row-${ws.code}`}>
                        <TableCell>
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                            <TypeIcon className="w-4 h-4 text-slate-500" />
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{ws.code}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{lang === "de" ? ws.nameDe : ws.nameEn}</p>
                            <p className="text-xs text-slate-400">{lang === "de" ? ws.nameEn : ws.nameDe}</p>
                          </div>
                        </TableCell>
                        {!filterType && (
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{getTypeLabel(ws.type)}</Badge>
                          </TableCell>
                        )}
                        <TableCell className="font-mono text-xs">{ws.sortOrder}</TableCell>
                        <TableCell>
                          <Badge className={`text-xs ${ws.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                            {ws.isActive ? t("active") : t("inactive")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(ws)} data-testid={`btn-edit-ws-${ws.code}`}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="sm" variant="ghost" className="text-red-500 hover:text-red-700"
                              onClick={() => deleteMutation.mutate(ws.id)}
                              data-testid={`btn-delete-ws-${ws.code}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                {workstationList.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={filterType ? 6 : 7} className="text-center py-8 text-sm text-slate-400">
                      {t("noTransactions")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={resetForm}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editing ? t("edit") : t("add")} — {t("workstations")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("code")} *</label>
                  <Input
                    data-testid="input-ws-code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                    placeholder="table-04"
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("type")} *</label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                    <SelectTrigger data-testid="select-ws-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cage">{t("cage")}</SelectItem>
                      <SelectItem value="table">{t("table")}</SelectItem>
                      <SelectItem value="slot">Slot</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("nameEn")} *</label>
                  <Input
                    data-testid="input-ws-name-en"
                    value={formData.nameEn}
                    onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                    placeholder="Table 04"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("nameDe")} *</label>
                  <Input
                    data-testid="input-ws-name-de"
                    value={formData.nameDe}
                    onChange={(e) => setFormData({ ...formData, nameDe: e.target.value })}
                    placeholder="Tisch 04"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t("sortOrder")}</label>
                  <Input
                    data-testid="input-ws-sort"
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <Switch
                    data-testid="switch-ws-active"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                  <label className="text-sm font-medium">{t("active")}</label>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={resetForm}>
                  {t("cancel")}
                </Button>
                <Button
                  data-testid="button-save-ws"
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
      </main>
    </div>
  );
}
