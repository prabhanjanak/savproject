import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Download, RefreshCw, Grid3x3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MatrixRow {
  speciality: string;
  seats: Record<string, number>;
  total: number;
}

interface Matrix {
  units: string[];
  rows: MatrixRow[];
}

export default function SeatMatrixPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [importing, setImporting] = useState(false);

  const { data: matrix, isLoading, isError, refetch } = useQuery<Matrix>({
    queryKey: ["seat-matrix"],
    queryFn: () => api.get<Matrix>("/seat-matrix"),
  });

  const importMutation = useMutation({
    mutationFn: () => api.post<{ success: boolean; updated: number; inserted: number; total: number }>("/seat-matrix/import", {}),
    onSuccess: (data) => {
      toast({
        title: "Seat matrix imported",
        description: `${data.updated} specialities updated, ${data.inserted} new entries added`,
      });
      qc.invalidateQueries({ queryKey: ["seat-matrix"] });
      qc.invalidateQueries({ queryKey: ["specialities"] });
    },
    onError: (e: Error) => toast({ title: "Import failed", description: e.message, variant: "destructive" }),
  });

  const canEdit = user?.role === "super_admin" || user?.role === "program_admin" || user?.role === "central_exam_coordinator";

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
        <div className="flex items-center gap-3">
          <Grid3x3 className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Seat Matrix</h1>
        </div>
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground space-y-4">
            <p>Seat matrix file not found on the server.</p>
            <p className="text-sm">Please ensure <code className="bg-muted px-1 rounded">Seat_Matrix_June_2026_*.xlsx</code> is in the <code className="bg-muted px-1 rounded">attached_assets/</code> folder.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const grandTotal = matrix.rows.reduce((sum, r) => sum + r.total, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Grid3x3 className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Seat Matrix</h1>
            <p className="text-sm text-muted-foreground">Fellowship Seats — June 2026</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          {canEdit && (
            <Button
              size="sm"
              disabled={importMutation.isPending}
              onClick={() => importMutation.mutate()}
              className="bg-primary hover:bg-primary/90"
            >
              {importMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
              {importMutation.isPending ? "Importing…" : "Import into System"}
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <span>Unit-wise Seat Allocation</span>
            <Badge variant="secondary">{grandTotal} total seats</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-muted/50">
                  <th className="border border-border px-3 py-2 text-left font-semibold min-w-[160px] sticky left-0 bg-muted/50">
                    Speciality
                  </th>
                  {matrix.units.map((unit) => (
                    <th key={unit} className="border border-border px-3 py-2 text-center font-medium whitespace-nowrap min-w-[90px]">
                      {unit}
                    </th>
                  ))}
                  <th className="border border-border px-3 py-2 text-center font-semibold bg-primary/10 min-w-[70px]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {matrix.rows.map((row, idx) => (
                  <tr key={row.speciality} className={idx % 2 === 0 ? "bg-white" : "bg-muted/20"}>
                    <td className="border border-border px-3 py-2 font-medium sticky left-0 bg-inherit">
                      {row.speciality}
                    </td>
                    {matrix.units.map((unit) => {
                      const count = row.seats[unit] ?? 0;
                      return (
                        <td key={unit} className="border border-border px-3 py-2 text-center">
                          {count > 0 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-semibold text-xs">
                              {count}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border border-border px-3 py-2 text-center font-bold text-primary bg-primary/5">
                      {row.total}
                    </td>
                  </tr>
                ))}
                <tr className="bg-muted font-semibold">
                  <td className="border border-border px-3 py-2 sticky left-0 bg-muted">Total</td>
                  {matrix.units.map((unit) => {
                    const colTotal = matrix.rows.reduce((sum, r) => sum + (r.seats[unit] ?? 0), 0);
                    return (
                      <td key={unit} className="border border-border px-3 py-2 text-center">
                        {colTotal > 0 ? colTotal : "—"}
                      </td>
                    );
                  })}
                  <td className="border border-border px-3 py-2 text-center text-primary">{grandTotal}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {canEdit && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-amber-800">
              <strong>Import into System</strong> will update the seat counts in the specialities table, making them available for the allocation algorithm.
              The totals per speciality will be written; per-unit breakdown is shown here for reference only.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
