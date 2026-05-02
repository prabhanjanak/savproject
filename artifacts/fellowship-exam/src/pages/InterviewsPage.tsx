import { useState, useEffect } from "react";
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
import { Stethoscope, UserPlus, Trash2, Search, Star, Activity, RadioTower } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DoctorRow {
  doctorId: number; doctorName: string; doctorEmail: string;
  unitId: number | null; unitName: string | null;
  assignments: { id: number; candidateId: number; candidateName: string; candidateCode: string; scheduledAt: string | null; status: string; score: number | null; }[];
}

interface Candidate {
  id: number; candidateCode: string; fullName: string; status: string;
}

interface ScoreEntry {
  id: number; candidateId: number; candidateName: string; candidateCode: string;
  doctorId: number; doctorName: string; score: number; remarks: string | null; submittedAt: string;
}

interface DoctorAssignment {
  id: number; candidateId: number; candidateCode: string; candidateName: string;
  status: string; scheduledAt: string | null;
  existingScore: { id: number; score: number; remarks: string | null; submittedAt: string } | null;
}

interface PanelEntry {
  doctorId: number; doctorName: string; doctorEmail: string;
  unitId: number | null; unitName: string | null;
  isEngaged: boolean; engagedSince: string | null;
  currentCandidateId: number | null; currentCandidateName: string | null; currentCandidateCode: string | null;
  updatedAt: string;
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isCEC = user?.role === "central_exam_coordinator";
  const isAdmin = user?.role === "super_admin" || user?.role === "program_admin";
  const isDoctor = user?.role === "doctor";

  if (isDoctor) return <DoctorView toast={toast} qc={qc} />;
  if (isCEC || isAdmin) return <AdminView toast={toast} qc={qc} isCEC={isCEC} />;
  return null;
}

/* ─── Doctor View ─── */
function DoctorView({ toast, qc }: { toast: ReturnType<typeof import("@/hooks/use-toast").useToast>["toast"]; qc: ReturnType<typeof useQueryClient> }) {
  const { user } = useAuth();
  const [scoreOpen, setScoreOpen] = useState<DoctorAssignment | null>(null);
  const [score, setScore] = useState("");
  const [remarks, setRemarks] = useState("");

  const { data: assignments = [] } = useQuery<DoctorAssignment[]>({
    queryKey: ["doctor-assignments"],
    queryFn: () => api.get<DoctorAssignment[]>("/interviews/assignments"),
  });

  const { data: myStatus } = useQuery<{ isEngaged: boolean; currentCandidateId: number | null; currentCandidateName: string | null; currentCandidateCode: string | null }>({
    queryKey: ["panel-my-status"],
    queryFn: () => api.get("/panel/my-status"),
    refetchInterval: 5000,
  });

  const toggleStatus = useMutation({
    mutationFn: (body: { isEngaged: boolean; candidateId?: number | null }) =>
      api.patch("/panel/status", body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["panel-my-status"] }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const submitScore = useMutation({
    mutationFn: ({ candidateId, score, remarks }: { candidateId: number; score: number; remarks: string }) =>
      api.post("/interviews/scores", { candidateId, score, remarks }),
    onSuccess: () => { toast({ title: "Score submitted" }); qc.invalidateQueries({ queryKey: ["doctor-assignments"] }); setScoreOpen(null); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const isEngaged = myStatus?.isEngaged ?? false;

  return (
    <div className="p-6 space-y-6">
      {/* Live status toggle */}
      <Card className={`border-2 ${isEngaged ? "border-red-400 bg-red-50/50 dark:bg-red-950/20" : "border-green-400 bg-green-50/50 dark:bg-green-950/20"}`}>
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full animate-pulse ${isEngaged ? "bg-red-500" : "bg-green-500"}`} />
            <div>
              <p className={`font-semibold ${isEngaged ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}`}>
                {isEngaged ? "Engaged — Interview in Progress" : "Free — Available"}
              </p>
              {isEngaged && myStatus?.currentCandidateName && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Current candidate: <strong>{myStatus.currentCandidateName}</strong> ({myStatus.currentCandidateCode})
                </p>
              )}
            </div>
          </div>
          <Button
            variant={isEngaged ? "destructive" : "default"}
            size="sm"
            className="gap-2"
            disabled={toggleStatus.isPending}
            onClick={() => toggleStatus.mutate({ isEngaged: !isEngaged, candidateId: isEngaged ? null : undefined })}
          >
            <RadioTower className="h-4 w-4" />
            {isEngaged ? "Mark as Free" : "Mark as Engaged"}
          </Button>
        </CardContent>
      </Card>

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
            <div className="space-y-1.5"><Label>Score (0–100)</Label><Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} placeholder="75" /></div>
            <div className="space-y-1.5"><Label>Remarks (optional)</Label><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Clinical assessment notes…" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScoreOpen(null)}>Cancel</Button>
            <Button disabled={!score || submitScore.isPending} onClick={() => scoreOpen && submitScore.mutate({ candidateId: scoreOpen.candidateId, score: Number(score), remarks })}>
              {submitScore.isPending ? "Submitting…" : "Submit Score"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─── Admin / CEC View ─── */
function AdminView({ toast, qc, isCEC }: { toast: ReturnType<typeof import("@/hooks/use-toast").useToast>["toast"]; qc: ReturnType<typeof useQueryClient>; isCEC: boolean }) {
  const defaultTab = isCEC ? "live" : "panel";
  const [activeTab, setActiveTab] = useState<"live" | "panel" | "scores">(defaultTab);
  const [assignDoctorId, setAssignDoctorId] = useState<number | null>(null);
  const [assignCandidateId, setAssignCandidateId] = useState("");
  const [assignScheduled, setAssignScheduled] = useState("");
  const [candidateSearch, setCandidateSearch] = useState("");

  const { data: livePanel = [], isLoading: liveLoading } = useQuery<PanelEntry[]>({
    queryKey: ["panel-live"],
    queryFn: () => api.get<PanelEntry[]>("/panel/live"),
    refetchInterval: activeTab === "live" ? 4000 : false,
  });

  const { data: doctors = [], isLoading: doctorsLoading } = useQuery<DoctorRow[]>({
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
      setAssignDoctorId(null); setAssignCandidateId(""); setAssignScheduled("");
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

  const engagedCount = livePanel.filter((d) => d.isEngaged).length;
  const freeCount = livePanel.filter((d) => !d.isEngaged).length;

  const tabs = [
    ...(isCEC ? [{ key: "live" as const, label: "Live Panel", icon: Activity }] : []),
    { key: "panel" as const, label: "Doctor Panel", icon: Stethoscope },
    { key: "scores" as const, label: `Scores (${scores.length})`, icon: Star },
    ...(!isCEC ? [{ key: "live" as const, label: "Live Panel", icon: Activity }] : []),
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Interviews</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {doctors.length} doctors · {livePanel.filter((d) => d.isEngaged).length} engaged · {scores.length} scores
          </p>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {tabs.map((t) => (
            <Button key={t.key} variant={activeTab === t.key ? "default" : "outline"} size="sm" onClick={() => setActiveTab(t.key)}>
              <t.icon className="h-4 w-4 mr-1.5" />{t.label}
            </Button>
          ))}
        </div>
      </div>

      {/* ── LIVE PANEL ── */}
      {activeTab === "live" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card className="border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
              <CardContent className="flex items-center gap-3 py-4">
                <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center"><div className="h-3 w-3 rounded-full bg-green-500" /></div>
                <div><p className="text-2xl font-bold text-green-700 dark:text-green-400">{freeCount}</p><p className="text-xs text-green-600 dark:text-green-500">Doctors Free</p></div>
              </CardContent>
            </Card>
            <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800">
              <CardContent className="flex items-center gap-3 py-4">
                <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center"><div className="h-3 w-3 rounded-full animate-pulse bg-red-500" /></div>
                <div><p className="text-2xl font-bold text-red-700 dark:text-red-400">{engagedCount}</p><p className="text-xs text-red-600 dark:text-red-500">Interviews in Progress</p></div>
              </CardContent>
            </Card>
          </div>

          {liveLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading panel…</div>
          ) : livePanel.length === 0 ? (
            <div className="text-center py-16"><Activity className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" /><p className="text-muted-foreground">No panel doctors configured</p></div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {livePanel.map((d) => (
                <Card key={d.doctorId} className={`border-2 transition-all duration-500 ${d.isEngaged ? "border-red-300 bg-red-50/60 dark:bg-red-950/20 dark:border-red-700" : "border-green-300 bg-green-50/60 dark:bg-green-950/20 dark:border-green-700"}`}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{d.doctorName}</p>
                        {d.unitName && <p className="text-[11px] text-muted-foreground">{d.unitName}</p>}
                      </div>
                      <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold ${d.isEngaged ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"}`}>
                        <div className={`h-2 w-2 rounded-full ${d.isEngaged ? "bg-red-500 animate-pulse" : "bg-green-500"}`} />
                        {d.isEngaged ? "Engaged" : "Free"}
                      </div>
                    </div>
                    {d.isEngaged && d.currentCandidateName ? (
                      <div className="rounded-lg bg-background/70 border p-2.5 space-y-1">
                        <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Current Candidate</p>
                        <p className="text-sm font-semibold">{d.currentCandidateName}</p>
                        {d.currentCandidateCode && <p className="text-xs font-mono text-muted-foreground">{d.currentCandidateCode}</p>}
                        {d.engagedSince && (
                          <p className="text-[11px] text-muted-foreground">
                            Since {new Date(d.engagedSince).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        )}
                      </div>
                    ) : !d.isEngaged ? (
                      <p className="text-xs text-green-600 dark:text-green-400">Ready for next candidate</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Interview in progress</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground">Auto-refreshes every 4 seconds</p>
        </div>
      )}

      {/* ── DOCTOR PANEL ── */}
      {activeTab === "panel" && (
        <>
          {doctorsLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading…</div>
          ) : doctors.length === 0 ? (
            <div className="text-center py-16"><Stethoscope className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" /><p className="text-muted-foreground">No doctors found. Add doctors in the Users page.</p></div>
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
                                <td className="px-3 py-2 text-xs text-muted-foreground">{a.scheduledAt ? new Date(a.scheduledAt).toLocaleDateString("en-IN") : "—"}</td>
                                <td className="px-3 py-2"><Badge variant={a.status === "completed" ? "default" : "secondary"} className="text-[10px]">{a.status}</Badge></td>
                                <td className="px-3 py-2 text-right font-semibold text-sm">{a.score != null ? a.score : "—"}</td>
                                <td className="px-3 py-2 text-right">
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => removeMutation.mutate(a.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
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

      {/* ── SCORES ── */}
      {activeTab === "scores" && (
        <Card>
          <CardContent className="p-0">
            {scores.length === 0 ? (
              <div className="text-center py-16"><Star className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" /><p className="text-muted-foreground">No interview scores yet</p></div>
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
                        <td className="px-4 py-3"><p className="font-medium">{s.candidateName}</p><p className="text-xs text-muted-foreground font-mono">{s.candidateCode}</p></td>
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

      {/* Assign Dialog */}
      <Dialog open={assignDoctorId != null} onOpenChange={(o) => { if (!o) { setAssignDoctorId(null); setAssignCandidateId(""); setAssignScheduled(""); setCandidateSearch(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Assign Candidate to Doctor</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Search Candidate</Label>
              <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Name or code…" value={candidateSearch} onChange={(e) => setCandidateSearch(e.target.value)} className="pl-9" /></div>
            </div>
            <div className="space-y-1.5">
              <Label>Select Candidate <span className="text-red-500">*</span></Label>
              <Select value={assignCandidateId} onValueChange={setAssignCandidateId}>
                <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                <SelectContent>
                  {filteredCandidates.slice(0, 50).map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.fullName} <span className="text-muted-foreground text-xs ml-1">({c.candidateCode})</span></SelectItem>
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
            <Button disabled={!assignCandidateId || assignMutation.isPending} onClick={() => assignDoctorId && assignMutation.mutate({ doctorId: assignDoctorId, candidateId: Number(assignCandidateId), scheduledAt: assignScheduled || undefined })}>
              {assignMutation.isPending ? "Assigning…" : "Assign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
