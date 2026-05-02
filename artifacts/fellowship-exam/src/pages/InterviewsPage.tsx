import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DoctorAssignment {
  id: number;
  candidateId: number;
  candidateCode: string;
  candidateName: string;
  status: string;
  scheduledAt: string | null;
  score: number | null;
}

interface InterviewScore {
  id: number;
  candidateId: number;
  doctorId: number;
  score: number;
  remarks: string | null;
  submittedAt: string;
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [scoreOpen, setScoreOpen] = useState<DoctorAssignment | null>(null);
  const [score, setScore] = useState("");
  const [remarks, setRemarks] = useState("");

  const { data: assignments = [] } = useQuery<DoctorAssignment[]>({
    queryKey: ["doctor-assignments"],
    queryFn: () => api.get<DoctorAssignment[]>("/interviews/assignments"),
    enabled: user?.role === "doctor",
  });

  const { data: allScores = [] } = useQuery<InterviewScore[]>({
    queryKey: ["interview-scores"],
    queryFn: () => api.get<InterviewScore[]>("/interviews/scores"),
    enabled: user?.role === "super_admin" || user?.role === "program_admin",
  });

  const submitScore = useMutation({
    mutationFn: ({ candidateId, score, remarks }: { candidateId: number; score: number; remarks: string }) =>
      api.post<InterviewScore>(`/interviews/scores`, { candidateId, score, remarks }),
    onSuccess: () => {
      toast({ title: "Score submitted" });
      qc.invalidateQueries({ queryKey: ["doctor-assignments"] });
      setScoreOpen(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (user?.role === "doctor") {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">My Interview Assignments</h1>
          <p className="text-muted-foreground text-sm mt-1">{assignments.length} candidates assigned</p>
        </div>

        {assignments.length === 0 ? (
          <div className="text-center py-12">
            <Stethoscope className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">No candidates assigned yet</p>
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Code</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Scheduled</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a) => (
                    <tr key={a.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{a.candidateName}</td>
                      <td className="px-4 py-3 font-mono text-xs">{a.candidateCode}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {a.scheduledAt ? new Date(a.scheduledAt).toLocaleString("en-IN") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={a.status === "completed" ? "default" : "secondary"} className="text-[10px]">
                          {a.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => { setScoreOpen(a); setScore(""); setRemarks(""); }}>
                          {a.score != null ? `Score: ${a.score}` : "Submit Score"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        <Dialog open={!!scoreOpen} onOpenChange={() => setScoreOpen(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Submit Interview Score</DialogTitle></DialogHeader>
            {scoreOpen && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Candidate: <strong>{scoreOpen.candidateName}</strong></p>
                <div className="space-y-1">
                  <Label>Score (0–100)</Label>
                  <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} placeholder="75" />
                </div>
                <div className="space-y-1">
                  <Label>Remarks (optional)</Label>
                  <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Observations…" />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setScoreOpen(null)}>Cancel</Button>
              <Button
                disabled={!score || submitScore.isPending}
                onClick={() => scoreOpen && submitScore.mutate({ candidateId: scoreOpen.candidateId, score: Number(score), remarks })}
              >
                {submitScore.isPending ? "Submitting…" : "Submit"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Interview Scores</h1>
        <p className="text-muted-foreground text-sm mt-1">{allScores.length} scores recorded</p>
      </div>

      {allScores.length === 0 ? (
        <div className="text-center py-12">
          <Star className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">No interview scores yet</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate ID</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Doctor ID</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Score</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Remarks</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                </tr>
              </thead>
              <tbody>
                {allScores.map((s) => (
                  <tr key={s.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3">{s.candidateId}</td>
                    <td className="px-4 py-3">{s.doctorId}</td>
                    <td className="px-4 py-3 font-semibold text-primary">{s.score}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.remarks ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(s.submittedAt).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
