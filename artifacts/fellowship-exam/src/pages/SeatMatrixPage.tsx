import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2, RefreshCw, Download, Calendar, MapPin, Pencil, Check, X as XIcon, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SeatCell { total: number; allocated: number; }
interface MatrixRow {
  speciality: string;
  seats: Record<string, SeatCell>;
  total: number;
  totalAllocated: number;
}
interface InterviewSlot {
  displayDate: string;
  category: string;
  specialities: string[];
  venue: string;
}
interface InductionDate {
  displayDate: string;
  event: string;
  venue: string;
}
interface Matrix {
  units: string[];
  rows: MatrixRow[];
  source: "db" | "excel";
  interviewSchedule: InterviewSlot[];
  inductionDates: InductionDate[];
}

interface EditingCell { speciality: string; unit: string; value: string; }

export default function SeatMatrixPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);

  // Dialogs
  const [addSpecOpen, setAddSpecOpen] = useState(false);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [newSpecName, setNewSpecName] = useState("");
  const [newUnitName, setNewUnitName] = useState("");
  const [deleteSpecName, setDeleteSpecName] = useState<string | null>(null);
  const [deleteUnitName, setDeleteUnitName] = useState<string | null>(null);

  const canEdit = ["super_admin", "program_admin", "central_exam_coordinator"].includes(user?.role ?? "");

  const { data: matrix, isLoading, isError, refetch } = useQuery<Matrix>({
    queryKey: ["seat-matrix"],
    queryFn: () => api.get<Matrix>("/seat-matrix"),
  });

  const importMutation = useMutation({
    mutationFn: () => api.post<{ success: boolean; updated: number; inserted: number; total: number }>("/seat-matrix/import", {}),
    onSuccess: (data) => {
      toast({ title: "Seat matrix imported", description: `${data.updated + data.inserted} specialities updated from Excel` });
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Import failed", description: e.message, variant: "destructive" }),
  });

  const seedMutation = useMutation({
    mutationFn: () => api.post<{ success: boolean; specialities: number; units: number; total: number }>("/seat-matrix/seed", {}),
    onSuccess: (data) => {
      toast({ title: "Jul-26 matrix loaded", description: `${data.specialities} specialities × ${data.units} units — ${data.total} total seats` });
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Seed failed", description: e.message, variant: "destructive" }),
  });

  const editMutation = useMutation({
    mutationFn: ({ speciality, unit, totalSeats }: { speciality: string; unit: string; totalSeats: number }) =>
      api.patch(`/seat-matrix/${encodeURIComponent(speciality)}/${encodeURIComponent(unit)}`, { totalSeats }),
    onSuccess: () => {
      toast({ title: "Seat count updated" });
      setEditingCell(null);
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => {
      toast({ title: "Update failed", description: e.message, variant: "destructive" });
      setEditingCell(null);
    },
  });

  const addSpecMutation = useMutation({
    mutationFn: (name: string) => api.post("/seat-matrix/speciality", { name }),
    onSuccess: () => {
      toast({ title: "Speciality added" });
      setAddSpecOpen(false);
      setNewSpecName("");
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Failed to add speciality", description: e.message, variant: "destructive" }),
  });

  const addUnitMutation = useMutation({
    mutationFn: (name: string) => api.post("/seat-matrix/unit", { name }),
    onSuccess: () => {
      toast({ title: "Unit added" });
      setAddUnitOpen(false);
      setNewUnitName("");
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Failed to add unit", description: e.message, variant: "destructive" }),
  });

  const deleteSpecMutation = useMutation({
    mutationFn: (name: string) => api.delete(`/seat-matrix/speciality/${encodeURIComponent(name)}`),
    onSuccess: () => {
      toast({ title: "Speciality deleted" });
      setDeleteSpecName(null);
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Failed to delete", description: e.message, variant: "destructive" }),
  });

  const deleteUnitMutation = useMutation({
    mutationFn: (name: string) => api.delete(`/seat-matrix/unit/${encodeURIComponent(name)}`),
    onSuccess: () => {
      toast({ title: "Unit deleted" });
      setDeleteUnitName(null);
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
    },
    onError: (e: Error) => toast({ title: "Failed to delete", description: e.message, variant: "destructive" }),
  });

  const startEdit = (speciality: string, unit: string, currentTotal: number) => {
    if (!canEdit) return;
    setEditingCell({ speciality, unit, value: String(currentTotal) });
  };

  const saveEdit = () => {
    if (!editingCell) return;
    const v = Number(editingCell.value);
    if (isNaN(v) || v < 0) {
      toast({ title: "Invalid value", description: "Please enter a valid non-negative number", variant: "destructive" });
      return;
    }
    editMutation.mutate({ speciality: editingCell.speciality, unit: editingCell.unit, totalSeats: v });
  };

  const cancelEdit = () => setEditingCell(null);

  if (isLoading) {
    return (
      <div className="p-6 flex items-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span className="text-muted-foreground">Loading seat matrix…</span>
      </div>
    );
  }

  if (isError || !matrix) {
    return (
      <div className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">Seat Matrix</h1>
        <Card className="border-dashed">
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-muted-foreground">Seat matrix not yet set up.</p>
            {canEdit && (
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending} className="gap-2">
                  {seedMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Loading…</> : <><Plus className="h-4 w-4" />Load Jul-26 Data</>}
                </Button>
                <Button variant="outline" onClick={() => importMutation.mutate()} disabled={importMutation.isPending} className="gap-2">
                  {importMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Importing…</> : <><Download className="h-4 w-4" />Import from Excel</>}
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              "Load Jul-26 Data" fills in the official Jul-26 seat matrix (8 specialities × 13 units, 66 seats).<br />
              Or use "Import from Excel" if you have a Seat_Matrix_*.xlsx file in the project.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalSeatsAll = matrix.rows.reduce((s, r) => s + r.total, 0);
  const totalAllocatedAll = matrix.rows.reduce((s, r) => s + r.totalAllocated, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Seat Matrix</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Fellowship Seats — June 2026 Intake
            <Badge variant="outline" className="ml-2 text-xs">{matrix.source === "db" ? "Live DB" : "Excel Preview"}</Badge>
          </p>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setAddSpecOpen(true)}>
                <Plus className="h-4 w-4" /> Add Speciality
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setAddUnitOpen(true)}>
                <Plus className="h-4 w-4" /> Add Unit
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
                {seedMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Loading…</> : <><Plus className="h-4 w-4" />Load Jul-26 Data</>}
              </Button>
              <Button size="sm" className="gap-2" onClick={() => importMutation.mutate()} disabled={importMutation.isPending}>
                {importMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" />Importing…</> : <><Download className="h-4 w-4" />Import Excel</>}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-0 bg-blue-50 dark:bg-blue-950/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Seats</p>
            <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{totalSeatsAll}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-emerald-50 dark:bg-emerald-950/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Allocated</p>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{totalAllocatedAll}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-amber-50 dark:bg-amber-950/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Remaining</p>
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{totalSeatsAll - totalAllocatedAll}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-purple-50 dark:bg-purple-950/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Specialities</p>
            <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{matrix.rows.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Interview Schedule */}
      {matrix.interviewSchedule && matrix.interviewSchedule.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Interview Schedule — June 2026
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {matrix.interviewSchedule.map((slot) => (
              <div key={slot.category} className="flex flex-wrap items-start gap-3 p-3 rounded-lg border bg-muted/20">
                <div className="min-w-32">
                  <p className="font-semibold text-sm">{slot.displayDate}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                    <MapPin className="h-3 w-3" /> {slot.venue}
                  </div>
                </div>
                <div className="flex-1">
                  <Badge variant="outline" className="mb-1.5 text-xs">{slot.category}</Badge>
                  <div className="flex flex-wrap gap-1">
                    {slot.specialities.map((s) => (
                      <span key={s} className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">{s}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {matrix.inductionDates.map((d) => (
              <div key={d.event} className="flex flex-wrap items-start gap-3 p-3 rounded-lg border bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
                <div className="min-w-32">
                  <p className="font-semibold text-sm">{d.displayDate}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                    <MapPin className="h-3 w-3" /> {d.venue}
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">{d.event}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Seat Matrix Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 justify-between">
            <span>Unit-wise Seat Distribution</span>
            {canEdit && (
              <span className="text-xs font-normal text-muted-foreground flex items-center gap-1">
                <Pencil className="h-3 w-3" /> Click a cell to edit seat count
              </span>
            )}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Format: <span className="font-medium">Allocated / Total</span> seats per unit</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b bg-muted/40 sticky top-0">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap min-w-36">Speciality</th>
                  {matrix.units.map((u) => (
                    <th key={u} className="text-center px-2 py-3 font-medium text-muted-foreground whitespace-nowrap min-w-20 group">
                      <div className="flex flex-col items-center gap-1">
                        <span>{u}</span>
                        {canEdit && (
                          <button
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                            title={`Delete unit "${u}"`}
                            onClick={() => setDeleteUnitName(u)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="text-center px-3 py-3 font-semibold whitespace-nowrap bg-muted/60">Total</th>
                  {canEdit && <th className="px-2 py-3 w-8" />}
                </tr>
              </thead>
              <tbody>
                {matrix.rows.map((row) => (
                  <tr key={row.speciality} className="border-b last:border-0 hover:bg-muted/10 group">
                    <td className="px-4 py-2.5 font-medium whitespace-nowrap">{row.speciality}</td>
                    {matrix.units.map((u) => {
                      const cell = row.seats[u] ?? { total: 0, allocated: 0 };
                      const isEditing = editingCell?.speciality === row.speciality && editingCell?.unit === u;
                      const pct = cell.total > 0 ? Math.round((cell.allocated / cell.total) * 100) : 0;

                      if (isEditing) {
                        return (
                          <td key={u} className="px-1 py-1.5 text-center">
                            <div className="flex items-center gap-1 justify-center">
                              <Input
                                type="number"
                                min={0}
                                value={editingCell.value}
                                onChange={(e) => setEditingCell((prev) => prev ? { ...prev, value: e.target.value } : null)}
                                className="h-7 w-16 text-xs text-center"
                                onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") cancelEdit(); }}
                                autoFocus
                              />
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-emerald-600" onClick={saveEdit} disabled={editMutation.isPending}>
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground" onClick={cancelEdit}>
                                <XIcon className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={u}
                          className={`px-2 py-2.5 text-center ${canEdit ? "cursor-pointer hover:bg-primary/5 group/cell" : ""} ${cell.total === 0 ? "text-muted-foreground/30" : ""}`}
                          onClick={() => startEdit(row.speciality, u, cell.total)}
                        >
                          {cell.total === 0 ? (
                            <span className="text-muted-foreground/40">—</span>
                          ) : (
                            <div className="space-y-0.5">
                              <div className={`font-semibold ${cell.allocated >= cell.total ? "text-red-600" : cell.allocated > 0 ? "text-amber-600" : "text-foreground"}`}>
                                {cell.allocated}/{cell.total}
                              </div>
                              {cell.total > 0 && (
                                <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                                  <div
                                    className={`h-1 rounded-full ${pct >= 100 ? "bg-red-500" : pct > 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                                    style={{ width: `${Math.min(pct, 100)}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          )}
                          {canEdit && cell.total > 0 && (
                            <Pencil className="h-2.5 w-2.5 text-muted-foreground/40 inline ml-1 opacity-0 group-hover/cell:opacity-100 transition-opacity" />
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-center bg-muted/20 font-semibold">
                      <span className={row.totalAllocated >= row.total ? "text-red-600" : row.totalAllocated > 0 ? "text-amber-600" : "text-foreground"}>
                        {row.totalAllocated}/{row.total}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-2 py-2.5 text-center">
                        <button
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive/60 hover:text-destructive"
                          title={`Delete speciality "${row.speciality}"`}
                          onClick={() => setDeleteSpecName(row.speciality)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t bg-muted/30">
                <tr>
                  <td className="px-4 py-2.5 font-bold text-sm">Total</td>
                  {matrix.units.map((u) => {
                    const colTotal = matrix.rows.reduce((s, r) => s + (r.seats[u]?.total ?? 0), 0);
                    const colAlloc = matrix.rows.reduce((s, r) => s + (r.seats[u]?.allocated ?? 0), 0);
                    return (
                      <td key={u} className="px-2 py-2.5 text-center font-semibold text-xs">
                        {colAlloc}/{colTotal}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 text-center font-bold bg-muted/40">
                    {totalAllocatedAll}/{totalSeatsAll}
                  </td>
                  {canEdit && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Speciality Dialog */}
      <Dialog open={addSpecOpen} onOpenChange={(o) => { setAddSpecOpen(o); if (!o) setNewSpecName(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Speciality</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Speciality Name</Label>
              <Input
                placeholder="e.g., Cornea, Vitreo Retina"
                value={newSpecName}
                onChange={(e) => setNewSpecName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && newSpecName.trim()) addSpecMutation.mutate(newSpecName.trim()); }}
                autoFocus
              />
            </div>
            <p className="text-xs text-muted-foreground">This will add a new row for the speciality across all existing unit columns with 0 seats.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSpecOpen(false)}>Cancel</Button>
            <Button
              disabled={!newSpecName.trim() || addSpecMutation.isPending}
              onClick={() => addSpecMutation.mutate(newSpecName.trim())}
            >
              {addSpecMutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Adding…</> : "Add Speciality"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Unit Dialog */}
      <Dialog open={addUnitOpen} onOpenChange={(o) => { setAddUnitOpen(o); if (!o) setNewUnitName(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Unit</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Unit Name</Label>
              <Input
                placeholder="e.g., Bangalore, Chennai, Hyderabad"
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && newUnitName.trim()) addUnitMutation.mutate(newUnitName.trim()); }}
                autoFocus
              />
            </div>
            <p className="text-xs text-muted-foreground">This will add a new column for the unit across all existing speciality rows with 0 seats.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddUnitOpen(false)}>Cancel</Button>
            <Button
              disabled={!newUnitName.trim() || addUnitMutation.isPending}
              onClick={() => addUnitMutation.mutate(newUnitName.trim())}
            >
              {addUnitMutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Adding…</> : "Add Unit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Speciality Confirm */}
      <Dialog open={deleteSpecName !== null} onOpenChange={(o) => { if (!o) setDeleteSpecName(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Speciality?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently remove <strong className="text-foreground">"{deleteSpecName}"</strong> and all its seat data across all units. This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteSpecName(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteSpecMutation.isPending}
              onClick={() => deleteSpecName && deleteSpecMutation.mutate(deleteSpecName)}
            >
              {deleteSpecMutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Deleting…</> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Unit Confirm */}
      <Dialog open={deleteUnitName !== null} onOpenChange={(o) => { if (!o) setDeleteUnitName(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Unit?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently remove the column <strong className="text-foreground">"{deleteUnitName}"</strong> and all its seat data across all specialities. This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUnitName(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteUnitMutation.isPending}
              onClick={() => deleteUnitName && deleteUnitMutation.mutate(deleteUnitName)}
            >
              {deleteUnitMutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Deleting…</> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
