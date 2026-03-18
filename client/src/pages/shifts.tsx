import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/lib/auth-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Shift } from "@shared/schema";
import {
  Clock,
  PlayCircle,
  StopCircle,
  CheckCircle2,
  ClipboardCheck,
  History,
  ArrowRight,
  UserCheck,
  Calculator,
} from "lucide-react";

export default function ShiftsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const params = useParams<{ cageId: string }>();
  const cageId = params.cageId || "main";
  const [openDialogOpen, setOpenDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [countDialogOpen, setCountDialogOpen] = useState(false);
  const [openingInventory, setOpeningInventory] = useState("0");
  const [openingJetonInventory, setOpeningJetonInventory] = useState("0");
  const [closingInventory, setClosingInventory] = useState("0");
  const [closingJetonInventory, setClosingJetonInventory] = useState("0");
  const [inventoryType, setInventoryType] = useState<"fixed" | "floating">("fixed");
  const [handoverNotes, setHandoverNotes] = useState("");

  const { data: activeShift } = useQuery<Shift | null>({
    queryKey: ["/api/shifts/active", cageId],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/shifts/active?cageId=${cageId}`, { credentials: "include" });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("Failed");
        return res.json();
      } catch {
        return null;
      }
    },
  });

  const { data: shiftHistory = [] } = useQuery<Shift[]>({
    queryKey: ["/api/shifts", cageId],
    queryFn: async () => {
      const res = await fetch(`/api/shifts?cageId=${cageId}`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const openShiftMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/shifts", {
        shiftNumber: (shiftHistory.length || 0) + 1,
        openedBy: user!.id,
        inventoryType,
        openingInventory,
        openingJetonInventory,
        status: "open",
        cageId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", cageId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active", cageId] });
      toast({ title: t("shiftOpened") });
      setOpenDialogOpen(false);
    },
  });

  const startCountingMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/shifts/${activeShift!.id}`, {
        status: "counting",
        countedBy: user!.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", cageId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active", cageId] });
    },
  });

  const confirmCountMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/shifts/${activeShift!.id}`, {
        status: "confirmed",
        confirmedBy: user!.id,
        closingInventory,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", cageId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active", cageId] });
      setCountDialogOpen(false);
    },
  });

  const closeShiftMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/shifts/${activeShift!.id}`, {
        status: "closed",
        closedBy: user!.id,
        closingInventory,
        closingJetonInventory,
        handoverNotes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts", cageId] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/active", cageId] });
      toast({ title: t("shiftClosed") });
      setCloseDialogOpen(false);
      setHandoverNotes("");
      setClosingInventory("0");
    },
  });

  const statusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-emerald-100 text-emerald-700";
      case "counting": return "bg-blue-100 text-blue-700";
      case "confirmed": return "bg-purple-100 text-purple-700";
      case "closed": return "bg-slate-100 text-slate-600";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "open": return t("open");
      case "counting": return t("counting");
      case "confirmed": return t("confirmed");
      case "closed": return t("closed");
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      {activeShift ? (
        <Card className="border-2 border-emerald-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-emerald-100/50 pb-3">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                {t("currentShift")} #{activeShift.shiftNumber}
              </span>
              <Badge className={statusColor(activeShift.status)}>
                {statusLabel(activeShift.status)}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">{t("inventoryType")}</p>
                <p className="font-semibold mt-0.5">{activeShift.inventoryType === "fixed" ? t("fixed") : t("floating")}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">{t("openingInventory")}</p>
                <p className="font-semibold font-mono mt-0.5">{parseFloat(activeShift.openingInventory).toLocaleString("de-DE", { minimumFractionDigits: 2 })}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">{t("date")}</p>
                <p className="font-semibold mt-0.5">{new Date(activeShift.openedAt).toLocaleDateString("de-DE")}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">{t("time")}</p>
                <p className="font-semibold mt-0.5">{new Date(activeShift.openedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {activeShift.status === "open" && (
                <Button
                  data-testid="button-start-counting"
                  onClick={() => startCountingMutation.mutate()}
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  {t("startCounting")}
                </Button>
              )}
              {activeShift.status === "counting" && (
                <Button
                  data-testid="button-confirm-count"
                  onClick={() => setCountDialogOpen(true)}
                  variant="outline"
                  className="border-purple-300 text-purple-700 hover:bg-purple-50"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {t("confirmCount")}
                </Button>
              )}
              {(activeShift.status === "confirmed" || activeShift.status === "open" || activeShift.status === "counting") && (
                <Button
                  data-testid="button-close-shift"
                  onClick={() => setCloseDialogOpen(true)}
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <StopCircle className="w-4 h-4 mr-2" />
                  {t("closeShift")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed border-2 border-slate-300">
          <CardContent className="py-12 text-center">
            <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 mb-4">{t("noActiveShift")}</p>
            <Button
              data-testid="button-open-shift"
              onClick={() => setOpenDialogOpen(true)}
              className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              {t("openShift")}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="w-4 h-4" />
            {t("shiftHistory")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="max-h-96">
            <div className="divide-y">
              {shiftHistory
                .sort((a, b) => b.shiftNumber - a.shiftNumber)
                .map((shift) => (
                  <div key={shift.id} className="px-4 py-3 flex items-center gap-4" data-testid={`shift-row-${shift.id}`}>
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-sm text-slate-600">
                      #{shift.shiftNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge className={`text-xs ${statusColor(shift.status)}`}>
                          {statusLabel(shift.status)}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {shift.inventoryType === "fixed" ? t("fixed") : t("floating")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(shift.openedAt).toLocaleString("de-DE")}
                        {shift.closedAt && (
                          <>
                            <ArrowRight className="w-3 h-3 inline mx-1" />
                            {new Date(shift.closedAt).toLocaleString("de-DE")}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">{t("openingInventory")}</p>
                      <p className="font-mono text-sm font-semibold">{parseFloat(shift.openingInventory).toLocaleString("de-DE", { minimumFractionDigits: 2 })}</p>
                    </div>
                    {shift.closingInventory && (
                      <div className="text-right">
                        <p className="text-xs text-slate-400">{t("closingInventory")}</p>
                        <p className="font-mono text-sm font-semibold">{parseFloat(shift.closingInventory).toLocaleString("de-DE", { minimumFractionDigits: 2 })}</p>
                      </div>
                    )}
                  </div>
                ))}
              {shiftHistory.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-slate-400">
                  {t("noTransactions")}
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={openDialogOpen} onOpenChange={setOpenDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-emerald-600" />
              {t("openShift")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("inventoryType")}</label>
              <Select value={inventoryType} onValueChange={(v) => setInventoryType(v as "fixed" | "floating")}>
                <SelectTrigger data-testid="select-inventory-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">{t("fixed")}</SelectItem>
                  <SelectItem value="floating">{t("floating")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("openingInventory")} (€)</label>
                <Input
                  data-testid="input-opening-inventory"
                  type="number"
                  step="0.01"
                  value={openingInventory}
                  onChange={(e) => setOpeningInventory(e.target.value)}
                  className="font-mono text-lg h-12"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("openingJetonInventory")}</label>
                <Input
                  data-testid="input-opening-jeton-inventory"
                  type="number"
                  step="0.01"
                  value={openingJetonInventory}
                  onChange={(e) => setOpeningJetonInventory(e.target.value)}
                  className="font-mono text-lg h-12"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpenDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              data-testid="button-confirm-open-shift"
              onClick={() => openShiftMutation.mutate()}
              disabled={openShiftMutation.isPending}
              className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
            >
              {t("openShift")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={countDialogOpen} onOpenChange={setCountDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-purple-600" />
              {t("confirmCount")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("closingInventory")}</label>
              <Input
                data-testid="input-confirm-closing-inventory"
                type="number"
                step="0.01"
                value={closingInventory}
                onChange={(e) => setClosingInventory(e.target.value)}
                className="font-mono text-lg h-12"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCountDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              data-testid="button-confirm-count-submit"
              onClick={() => confirmCountMutation.mutate()}
              disabled={confirmCountMutation.isPending}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StopCircle className="w-5 h-5 text-red-600" />
              {t("closeShift")} — {t("handover")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("closingInventory")} (€)</label>
                <Input
                  data-testid="input-closing-inventory"
                  type="number"
                  step="0.01"
                  value={closingInventory}
                  onChange={(e) => setClosingInventory(e.target.value)}
                  className="font-mono text-lg h-12"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("closingJetonInventory")}</label>
                <Input
                  data-testid="input-closing-jeton-inventory"
                  type="number"
                  step="0.01"
                  value={closingJetonInventory}
                  onChange={(e) => setClosingJetonInventory(e.target.value)}
                  className="font-mono text-lg h-12"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("handoverNotes")}</label>
              <Textarea
                data-testid="input-handover-notes"
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder={t("handoverNotes")}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCloseDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              data-testid="button-confirm-close-shift"
              onClick={() => closeShiftMutation.mutate()}
              disabled={closeShiftMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {t("closeShift")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
