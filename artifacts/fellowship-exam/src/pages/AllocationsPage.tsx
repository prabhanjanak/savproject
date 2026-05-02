import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Award, Zap, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Program { id: number; name: string; }
interface Allocation {
  id: number;
  candidateId: number;
  candidateCode: string;
  candidateName: string;
  programId: number;
  specialityName: string | null;
  unitName: string | null;
  status: string;
  rank: number | null;
  totalScore: number | null;
}

const statusColors: Record<string, string> = {
  SELECTED: "bg-green-100 text-green-800",
  WAITLISTED: "bg-yellow-100 text-yellow-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function AllocationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selectedProgram, setSelectedProgram] = useState<string>("");

  const { data: programs = [] } = useQuery<Program[]>({
    queryKey: ["programs"],
    queryFn: () => api.get<Program[]>("/programs"),
  });

  const { data: allocations = [], isLoading } = useQuery<Allocation[]>({
    queryKey: ["allocations", selectedProgram],
    queryFn: () => api.get<Allocation[]>(`/allocations${selectedProgram ? `?programId=${selectedProgram}` : ""}`),
    enabled: !!selectedProgram,
  });

  const runAllocation = useMutation({
    mutationFn: (programId: number) => api.post<{ allocated: number }>(`/allocations/run`, { programId }),
    onSuccess: (data) => {
      toast({ title: `Allocation complete — ${data.allocated} candidates allocated` });
      qc.invalidateQueries({ queryKey: ["allocations"] });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const downloadLetter = async (allocationId: number) => {
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/allocations/${allocationId}/letter`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `allocation-letter-${allocationId}.pdf`; a.click();
    } catch {
      toast({ title: "Error downloading letter", variant: "destructive" });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Allocations</h1>
          <p className="text-muted-foreground text-sm mt-1">Fellowship seat allocations</p>
        </div>
        {selectedProgram && (
          <Button
            className="gap-2"
            variant="outline"
            onClick={() => runAllocation.mutate(Number(selectedProgram))}
            disabled={runAllocation.isPending}
          >
            <Zap className="h-4 w-4" />
            {runAllocation.isPending ? "Running…" : "Run Allocation"}
          </Button>
        )}
      </div>

      <div className="max-w-xs">
        <Select value={selectedProgram} onValueChange={setSelectedProgram}>
          <SelectTrigger><SelectValue placeholder="Select a program…" /></SelectTrigger>
          <SelectContent>
            {programs.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedProgram ? (
        <div className="text-center py-12">
          <Award className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">Select a program to view allocations</p>
        </div>
      ) : isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading…</div>
      ) : allocations.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No allocations yet for this program</p>
            <Button onClick={() => runAllocation.mutate(Number(selectedProgram))} disabled={runAllocation.isPending} className="gap-2">
              <Zap className="h-4 w-4" />
              {runAllocation.isPending ? "Running…" : "Run Allocation Now"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{allocations.length} allocations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Rank</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Speciality</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Unit</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Score</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Letter</th>
                  </tr>
                </thead>
                <tbody>
                  {allocations.map((a) => (
                    <tr key={a.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-bold text-muted-foreground">#{a.rank ?? "—"}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{a.candidateName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{a.candidateCode}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{a.specialityName ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.unitName ?? "—"}</td>
                      <td className="px-4 py-3 font-semibold">{a.totalScore?.toFixed(1) ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge className={statusColors[a.status] ?? ""} variant="secondary">{a.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => downloadLetter(a.id)}>
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
