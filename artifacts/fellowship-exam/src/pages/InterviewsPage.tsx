import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, UserPlus, Trash2, Search, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DoctorRow {
  doctorId: number;
  doctorName: string;
  doctorEmail: string;
  unitId: number | null;
  unitName: string | null;
  assignments: {
    id: number;
    candidateId: number;
    candidateName: string;
    candidateCode: string;
    scheduledAt: string | null;
    status: string;
    score: number | null;
  }[];
}

interface Candidate {
  id: number;
  candidateCode: string;
  fullName: string;
  status: string;
}

interface ScoreEntry {
  id: number;
  candidateId: number;
  candidateName: string;
  candidateCode: string;
  doctorId: number;
  doctorName: string;
  score: number;
  remarks: string | null;
  submittedAt: string;
}

interface DoctorAssignment {
  id: number;
  candidateId: number;
  candidateCode: string;
  candidateName: string;
  status: string;
  scheduledAt: string | null;
  existingScore: { id: number; score: number; remarks: string | null; submittedAt: string } | null;
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  // Doctor view
  const [scoreOpen, setScoreOpen] = useState<DoctorAssignment | null>(null);
  const [score, setScore] = useState("");
  const [remarks, setRemarks] = useState("");

  // Admin: assign dialog
  const [assignDoctorId, setAssignDoctorId] = useState<number | null>(null);
  const [assignCandidateId, setAssignCandidateId] = useState("");
  const [assignScheduled, setAssignScheduled] = useState("");
  const [candidateSearch, setCandidateSearch] = useState("");

  if (user?.role === "doctor") {
    return <DoctorView
      scoreOpen={scoreOpen} setScoreOpen={setScoreOpen}
      score={score} setScore={setScore}
      remarks={remarks} setRemarks={setRemarks}
      toast={toast} qc={qc}
    />;
  }

  return <AdminView
    toast={toast} qc={qc}
    assignDoctorId={assignDoctorId} setAssignDoctorId={setAssignDoctorId}
    assignCandidateId={assignCandidateId} setAssignCandidateId={setAssignCandidateId}
    assignScheduled={assignScheduled} setAssignScheduled={setAssignScheduled}
    candidateSearch={candidateSearch} setCandidateSearch={setCandidateSearch}
  />;
}

function DoctorView({ scoreOpen, setScoreOpen, score, setScore, remarks, setRemarks, toast, qc }: {
  scoreOpen: DoctorAssignment | null;
  setScoreOpen: (a: DoctorAssignment | null) => void;
  score: string; setScore: (s: string) => void;
  remarks: string; setRemarks: (r: string) => void;
  toast: ReturnType<typeof import("@/hooks/use-toast").useToast>["toast"];
  qc: ReturnType<typeof useQueryClient>;
}) {
  const { data: assignments = [] } = useQuery<DoctorAssignment[]>({
    queryKey: ["doctor-assignments"],
    queryFn: () => api.get<DoctorAssignment[]>("/interviews/assignments"),
  });

  const submitScore = useMutation({
    mutationFn: ({ candidateId, score, remarks }: { candidateId: number; score: number; remarks: string }) =>
      api.post("/interviews/scores", { candidateId, score, remarks }),
    onSuccess: () => {
      toast({ title: "Score submitted" });
      qc.invalidateQueries({ queryKey: ["doctor-assignments"] });
      setScoreOpen(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Interview Assignments</h1>
        <p className="text-muted-foreground text-sm mt-1">{assignments.length} candidates assigned</p>
      </div>

      {assignments.length === 0 ? (
        <div className="text-center py-16">
          <Stethoscope className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">No candidates assigned yet</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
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
                          {a.existingScore ? `Score: ${a.existingScore.score}` : a.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => { setScoreOpen(a); setScore(a.existingScore?.score?.toString() ?? ""); setRemarks(a.existingScore?.remarks ?? ""); }}>
                          {a.existingScore ? "Edit Score" : "Submit Score"}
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

      <Dialog open={!!scoreOpen} onOpenChange={() => setScoreOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Interview Score — {scoreOpen?.candidateName}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Score (0–100)</Label>
              <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} placeholder="75" />
            </div>
            <div className="space-y-1.5">
              <Label>Remarks (optional)</Label>
              <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Clinical assessment notes…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScoreOpen(null)}>Cancel</Button>
            <Button
              disabled={!score || submitScore.isPending}
              onClick={() => scoreOpen && submitScore.mutate({ candidateId: scoreOpen.candidateId, score: Number(score), remarks })}
            >
              {submitScore.isPending ? "Submitting…" : "Submit Score"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminView({ toast, qc, assignDoctorId, setAssignDoctorId, assignCandidateId, setAssignCandidateId, assignScheduled, setAssignScheduled, candidateSearch, setCandidateSearch }: {
  toast: ReturnType<typeof import("@/hooks/use-toast").useToast>["toast"];
  qc: ReturnType<typeof useQueryClient>;
  assignDoctorId: number | null; setAssignDoctorId: (id: number | null) => void;
  assignCandidateId: string; setAssignCandidateId: (v: string) => void;
  assignScheduled: string; setAssignScheduled: (v: string) => void;
  candidateSearch: string; setCandidateSearch: (v: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"panel" | "scores">("panel");

  const { data: doctors = [], isLoading } = useQuery<DoctorRow[]>({
    queryKey: ["doctor-assignments-admin"],
    queryFn: () => api.get<DoctorRow[]>("/interviews/doctor-assignments"),
  });

  const { data: scores = [] } = useQuery<ScoreEntry[]>({
    queryKey: ["interview-scores"],
    queryFn: () => api.get<ScoreEntry[]>("/interviews/scores"),
  });

  const { data: candidates = [] } = useQuery<Candidate[]>({
    queryKey: ["candidates"],
    queryFn: () => api.get<Candidate[]>("/candidates"),
  });

  const assignMutation = useMutation({
    mutationFn: (body: { doctorId: number; candidateId: number; scheduledAt?: string }) =>
      api.post("/interviews/assign", body),
    onSuccess: () => {
      toast({ title: "Candidate assigned" });
      qc.invalidateQueries({ queryKey: ["doctor-assignments-admin"] });
      setAssignDoctorId(null);
      setAssignCandidateId("");
      setAssignScheduled("");
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/interviews/assign/${id}`),
    onSuccess: () => { toast({ title: "Assignment removed" }); qc.invalidateQueries({ queryKey: ["doctor-assignments-admin"] }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const filteredCandidates = candidates.filter((c) =>
    !candidateSearch || c.fullName.toLowerCase().includes(candidateSearch.toLowerCase()) || c.candidateCode.toLowerCase().includes(candidateSearch.toLowerCase())
  );

  const totalAssigned = doctors.reduce((s, d) => s + d.assignments.length, 0);
  const totalCompleted = doctors.reduce((s, d) => s + d.assignments.filter((a) => a.status === "completed").length, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Interviews</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {doctors.length} doctors · {totalAssigned} assignments · {totalCompleted} completed
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant={activeTab === "panel" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("panel")}>
            <Stethoscope className="h-4 w-4 mr-1.5" /> Doctor Panel
          </Button>
          <Button variant={activeTab === "scores" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("scores")}>
            <Star className="h-4 w-4 mr-1.5" /> Scores ({scores.length})
          </Button>
        </div>
      </div>

      {activeTab === "panel" && (
        <>
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading…</div>
          ) : doctors.length === 0 ? (
            <div className="text-center py-16">
              <Stethoscope className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No doctors found. Add doctors in the Users page.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {doctors.map((d) => (
                <Card key={d.doctorId}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{d.doctorName}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">{d.doctorEmail}</p>
                        {d.unitName && <p className="text-xs text-primary mt-0.5">Unit: {d.unitName}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {d.assignments.length} assigned · {d.assignments.filter((a) => a.status === "completed").length} done
                        </Badge>
                        <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => setAssignDoctorId(d.doctorId)}>
                          <UserPlus className="h-3.5 w-3.5" /> Assign
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {d.assignments.length > 0 && (
                    <CardContent className="pt-0">
                      <div className="rounded-lg border overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/40 border-b">
                            <tr>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Candidate</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Code</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Scheduled</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Status</th>
                              <th className="text-right px-3 py-2 font-medium text-muted-foreground text-xs">Score</th>
                              <th className="text-right px-3 py-2"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {d.assignments.map((a) => (
                              <tr key={a.id} className="border-t hover:bg-muted/20">
                                <td className="px-3 py-2 font-medium text-sm">{a.candidateName}</td>
                                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{a.candidateCode}</td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">
                                  {a.scheduledAt ? new Date(a.scheduledAt).toLocaleDateString("en-IN") : "—"}
                                </td>
                                <td className="px-3 py-2">
                                  <Badge variant={a.status === "completed" ? "default" : "secondary"} className="text-[10px]">
                                    {a.status}
                                  </Badge>
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-sm">
                                  {a.score != null ? a.score : "—"}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                    onClick={() => removeMutation.mutate(a.id)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "scores" && (
        <Card>
          <CardContent className="p-0">
            {scores.length === 0 ? (
              <div className="text-center py-16">
                <Star className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">No interview scores yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-muted/40">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Doctor</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Score</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Remarks</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scores.map((s) => (
                      <tr key={s.id} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <p className="font-medium">{s.candidateName}</p>
                          <p className="text-xs text-muted-foreground font-mono">{s.candidateCode}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{s.doctorName}</td>
                        <td className="px-4 py-3 font-bold text-lg text-primary">{s.score}</td>
                        <td className="px-4 py-3 text-muted-foreground text-sm">{s.remarks ?? "—"}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(s.submittedAt).toLocaleDateString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Assign Candidate Dialog */}
      <Dialog open={assignDoctorId != null} onOpenChange={(o) => { if (!o) { setAssignDoctorId(null); setAssignCandidateId(""); setAssignScheduled(""); setCandidateSearch(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Candidate to Doctor</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Search Candidate</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Name or code…" value={candidateSearch} onChange={(e) => setCandidateSearch(e.target.value)} className="pl-9" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Select Candidate <span className="text-red-500">*</span></Label>
              <Select value={assignCandidateId} onValueChange={setAssignCandidateId}>
                <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                <SelectContent>
                  {filteredCandidates.slice(0, 50).map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.fullName} <span className="text-muted-foreground text-xs ml-1">({c.candidateCode})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Scheduled Date & Time (optional)</Label>
              <Input type="datetime-local" value={assignScheduled} onChange={(e) => setAssignScheduled(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDoctorId(null)}>Cancel</Button>
            <Button
              disabled={!assignCandidateId || assignMutation.isPending}
              onClick={() => assignDoctorId && assignMutation.mutate({
                doctorId: assignDoctorId,
                candidateId: Number(assignCandidateId),
                scheduledAt: assignScheduled || undefined,
              })}
            >
              {assignMutation.isPending ? "Assigning…" : "Assign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
