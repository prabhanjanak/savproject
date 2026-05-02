import { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCandidate,
  useAssignCandidateUnit,
  useListUnits,
  useListExams,
  useListCandidateExamAssignments,
  useSetCandidateExamAssignments,
  getGetCandidateQueryKey,
  getListCandidatesQueryKey,
  getListUnitsQueryKey,
  getListExamsQueryKey,
  getListCandidateExamAssignmentsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ChevronLeft, FileText, ListOrdered, ClipboardCheck, User as UserIcon, MapPin, BookOpen, Brain } from "lucide-react";
import { statusColor, statusLabel } from "@/lib/status";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

export function PsychometricTab({ candidateId }: { candidateId: number }) {
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  const [score, setScore] = useState<number | string>("");
  const [recommendation, setRecommendation] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const isCoordinator = user?.role === "admin" || user?.role === "exam_coordinator";

  const fetchStudent = async () => {
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/students/${candidateId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStudent(data);
        setScore(data.psychometric_score ?? "");
        setRecommendation(data.psychometric_recommendation ?? "");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [candidateId]);

  const handleUpload = async () => {
    if (!file) return;
    const token = localStorage.getItem("fellowship_token");
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`http://localhost:8000/api/students/${candidateId}/psychometric/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });
    if (res.ok) {
      toast({ title: "PDF Uploaded" });
      fetchStudent();
    }
  };

  const handleSaveScore = async () => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch(`http://localhost:8000/api/students/${candidateId}/psychometric/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ score: Number(score), recommendation })
    });
    if (res.ok) {
      toast({ title: "Score Saved" });
      fetchStudent();
    }
  };

  if (loading) return <div className="p-4 text-muted-foreground">Loading...</div>;
  if (!student) return <div className="p-4 text-muted-foreground">Student not found in new DB.</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Psychometric Evaluation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="text-sm font-medium mb-2">Psychometric Report PDF</h3>
          {student.psychometric_pdf ? (
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => window.open(`http://localhost:8000${student.psychometric_pdf}`, "_blank")}>
                <FileText className="mr-2 h-4 w-4" /> View PDF
              </Button>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground mb-4">No report uploaded yet.</div>
          )}
          {isCoordinator && (
            <div className="flex items-center gap-2 mt-4">
              <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} accept="application/pdf" className="text-sm" />
              <Button onClick={handleUpload} disabled={!file} size="sm">Upload PDF</Button>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 pt-4 border-t">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Score</h3>
            {isCoordinator ? (
              <input type="number" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={score} onChange={e => setScore(e.target.value)} placeholder="0-100" />
            ) : (
              <div className="text-2xl font-bold">{student.psychometric_score ?? "—"}</div>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Recommendation</h3>
            {isCoordinator ? (
              <Select value={recommendation} onValueChange={setRecommendation}>
                <SelectTrigger><SelectValue placeholder="Select recommendation" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Recommended">Recommended</SelectItem>
                  <SelectItem value="Cautiously Recommended">Cautiously Recommended</SelectItem>
                  <SelectItem value="Not Recommended">Not Recommended</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <div className="text-lg font-medium">{student.psychometric_recommendation ?? "—"}</div>
            )}
          </div>
        </div>

        {isCoordinator && (
          <Button onClick={handleSaveScore} className="mt-4">Save Evaluation</Button>
        )}
      </CardContent>
    </Card>
  );
}

function AllocationOverride({ candidateId }: { candidateId: number }) {
  const [unit, setUnit] = useState("");
  const [doctor, setDoctor] = useState("");
  const { toast } = useToast();
  
  const handleOverride = async () => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch(`http://localhost:8000/api/students/${candidateId}/allocation`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ allocated_unit: unit, allocated_doctor: doctor })
    });
    if (res.ok) {
      toast({ title: "Allocation Overridden" });
      setUnit("");
      setDoctor("");
    }
  };

  return (
    <div className="mt-8 pt-6 border-t">
      <h3 className="text-lg font-medium text-destructive mb-4">Manual Override Allocation</h3>
      <div className="flex items-end gap-4">
        <div className="flex-1">
          <div className="text-sm font-medium mb-1">Allocated Unit</div>
          <Input value={unit} onChange={e => setUnit(e.target.value)} placeholder="e.g. Bangalore" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium mb-1">Allocated Doctor</div>
          <Input value={doctor} onChange={e => setDoctor(e.target.value)} placeholder="e.g. Dr. Priya" />
        </div>
        <Button variant="destructive" onClick={handleOverride} disabled={!unit || !doctor}>Override</Button>
      </div>
    </div>
  );
}

function OfferLetterGenerator({ candidateId }: { candidateId: number }) {
  const [loading, setLoading] = useState(false);
  const [allocatedUnit, setAllocatedUnit] = useState<string | null>(null);
  const [allocatedDoctor, setAllocatedDoctor] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchStudent = async () => {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/students/${candidateId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAllocatedUnit(data.allocated_unit || null);
        setAllocatedDoctor(data.allocated_doctor || null);
      }
    };
    fetchStudent();
  }, [candidateId]);

  const handleGenerate = async (force: boolean = false) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/offer-letter/${candidateId}?force=${force}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        // Find extension from headers or default to pdf
        const cd = res.headers.get("content-disposition");
        let ext = "pdf";
        if (cd && cd.includes(".docx")) ext = "docx";
        
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `Offer_Letter_${candidateId}.${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast({ title: ext === "pdf" ? "Offer Letter PDF Downloaded" : "Offer Letter DOCX Downloaded (PDF fallback)" });
      } else {
        const err = await res.json();
        toast({ variant: "destructive", title: "Error", description: err.detail || "Failed to generate offer letter" });
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error generating letter" });
    } finally {
      setLoading(false);
    }
  };

  const isAllocated = allocatedUnit && allocatedDoctor;

  return (
    <div className="mt-8 pt-6 border-t">
      <h3 className="text-lg font-medium mb-4">Offer Letter</h3>
      <div className="flex items-center gap-4">
        {!isAllocated && (
          <div className="text-sm text-destructive font-medium">Complete allocation before generating letter</div>
        )}
        <Button onClick={() => handleGenerate(false)} disabled={!isAllocated || loading}>
          {loading ? "Generating..." : "Download Offer Letter"}
        </Button>
        {isAllocated && (
          <Button variant="outline" onClick={() => handleGenerate(true)} disabled={loading}>
            Force Regenerate
          </Button>
        )}
      </div>
    </div>
  );
}

export default function CandidateDetailPage() {
  const { user } = useAuth();
  const [, params] = useRoute<{ id: string }>("/candidates/:id");
  const id = Number(params?.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [unitId, setUnitId] = useState<string>("");

  const { data: candidate, isLoading } = useGetCandidate(id, {
    query: { enabled: !!id, queryKey: getGetCandidateQueryKey(id) },
  });
  const { data: units } = useListUnits({ query: { queryKey: getListUnitsQueryKey() } });
  const { data: allExams } = useListExams(undefined, { query: { queryKey: getListExamsQueryKey() } });
  const { data: assignedExams } = useListCandidateExamAssignments(id, {
    query: { enabled: !!id, queryKey: getListCandidateExamAssignmentsQueryKey(id) },
  });

  const assignMutation = useAssignCandidateUnit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListCandidatesQueryKey() });
        toast({ title: "Unit assigned" });
      },
    },
  });

  const setExamsMutation = useSetCandidateExamAssignments({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCandidateExamAssignmentsQueryKey(id) });
        toast({ title: "Exam assignments updated" });
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to update assignments";
        toast({ variant: "destructive", title: "Cannot save", description: msg });
      },
    },
  });

  const toggleExam = (examId: number) => {
    const current = new Set((assignedExams ?? []).map((a) => a.examId));
    if (current.has(examId)) current.delete(examId);
    else current.add(examId);
    setExamsMutation.mutate({ candidateId: id, data: { examIds: Array.from(current) } });
  };

  if (isLoading) return <div>Loading…</div>;
  if (!candidate) return <div>Candidate not found.</div>;

  return (
    <div className="space-y-6">
      <Link href="/candidates"><Button variant="ghost" size="sm" className="-ml-2"><ChevronLeft className="h-4 w-4 mr-1" /> All candidates</Button></Link>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs uppercase font-mono text-orange-600">{candidate.candidateCode}</div>
          <h1 className="text-3xl font-bold tracking-tight mt-1">{candidate.fullName}</h1>
          <div className="flex items-center gap-3 mt-2 text-muted-foreground">
            <span>{candidate.email}</span>
            <span>·</span>
            <span>{candidate.phone}</span>
            {candidate.unitName && (<><span>·</span><span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {candidate.unitName}</span></>)}
          </div>
        </div>
        <span className={`inline-flex px-3 py-1 rounded-full text-sm border ${statusColor(candidate.status)}`}>{statusLabel(candidate.status)}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">MCQ Score</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{candidate.mcqScore?.toFixed(1) ?? "—"}</div></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Psychometric</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{candidate.psychometricScore?.toFixed(1) ?? "—"}</div></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground font-normal">Interview</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{candidate.interviewScore?.toFixed(1) ?? "—"}</div></CardContent></Card>
        <Card className="bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200"><CardHeader className="pb-1"><CardTitle className="text-xs text-orange-700 font-normal">Total Score</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-orange-700">{candidate.totalScore?.toFixed(1) ?? "—"}</div></CardContent></Card>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><UserIcon className="h-4 w-4 mr-1" /> Profile</TabsTrigger>
          <TabsTrigger value="preferences"><ListOrdered className="h-4 w-4 mr-1" /> Preferences</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="h-4 w-4 mr-1" /> Documents</TabsTrigger>
          <TabsTrigger value="psychometric"><Brain className="h-4 w-4 mr-1" /> Psychometric</TabsTrigger>
          <TabsTrigger value="exams"><BookOpen className="h-4 w-4 mr-1" /> Assigned Exams</TabsTrigger>
          <TabsTrigger value="attempts"><ClipboardCheck className="h-4 w-4 mr-1" /> Exam Attempts</TabsTrigger>
          <TabsTrigger value="assignment"><MapPin className="h-4 w-4 mr-1" /> Unit</TabsTrigger>
        </TabsList>

        <TabsContent value="psychometric">
          <PsychometricTab candidateId={id} />
        </TabsContent>

        <TabsContent value="profile">
          <Card><CardContent className="grid grid-cols-2 gap-4 pt-6">
            <div><div className="text-xs text-muted-foreground">Date of birth</div><div className="font-medium">{candidate.dateOfBirth ?? "—"}</div></div>
            <div><div className="text-xs text-muted-foreground">Gender</div><div className="font-medium">{candidate.gender ?? "—"}</div></div>
            <div><div className="text-xs text-muted-foreground">Qualification</div><div className="font-medium">{candidate.qualification ?? "—"}</div></div>
            <div><div className="text-xs text-muted-foreground">College</div><div className="font-medium">{candidate.collegeName ?? "—"}</div></div>
            <div className="col-span-2"><div className="text-xs text-muted-foreground">Address</div><div className="font-medium">{candidate.address ?? "—"}</div></div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card><CardContent className="pt-6">
            {candidate.preferences && candidate.preferences.length > 0 ? (
              <ol className="space-y-2">
                {candidate.preferences.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 p-2 rounded border">
                    <span className="w-7 h-7 rounded-full bg-orange-100 text-orange-700 text-sm font-bold flex items-center justify-center">{p.preferenceOrder}</span>
                    <div><div className="font-medium">{p.specialityName}</div><div className="text-xs text-muted-foreground">{p.programName}</div></div>
                  </li>
                ))}
              </ol>
            ) : <div className="text-muted-foreground">No preferences submitted yet.</div>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card><CardContent className="p-0">
            {candidate.documents && candidate.documents.length > 0 ? (
              <Table><TableHeader><TableRow><TableHead>Type</TableHead><TableHead>File</TableHead><TableHead>Uploaded</TableHead></TableRow></TableHeader>
                <TableBody>{candidate.documents.map((d) => (
                  <TableRow key={d.id}><TableCell>{d.docType}</TableCell><TableCell className="font-mono text-xs">{d.fileName}</TableCell><TableCell className="text-muted-foreground text-sm">{new Date(d.uploadedAt).toLocaleString()}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            ) : <div className="p-6 text-muted-foreground">No documents uploaded.</div>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="exams">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Exams assigned to this candidate</CardTitle>
              <p className="text-sm text-muted-foreground">Tick the exams this candidate is permitted to take. Students will only see assigned exams in their dashboard.</p>
            </CardHeader>
            <CardContent>
              {!allExams || allExams.length === 0 ? (
                <div className="text-muted-foreground">No exams have been created yet.</div>
              ) : (
                <ul className="divide-y">
                  {allExams.map((e) => {
                    const isAssigned = (assignedExams ?? []).some((a) => a.examId === e.id);
                    return (
                      <li key={e.id} className="flex items-center justify-between py-3">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={isAssigned}
                            onCheckedChange={() => toggleExam(e.id)}
                            disabled={setExamsMutation.isPending}
                            className="mt-0.5"
                          />
                          <div>
                            <div className="font-medium">{e.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {e.kind.replace(/_/g, " ")} · {e.durationMinutes} min · {e.totalQuestions} questions
                            </div>
                          </div>
                        </div>
                        {isAssigned && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">Assigned</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attempts">
          <Card><CardContent className="p-0">
            {candidate.attempts && candidate.attempts.length > 0 ? (
              <Table><TableHeader><TableRow><TableHead>Exam</TableHead><TableHead>Kind</TableHead><TableHead>Score</TableHead><TableHead>Submitted</TableHead></TableRow></TableHeader>
                <TableBody>{candidate.attempts.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.examTitle}</TableCell>
                    <TableCell><span className="text-xs uppercase tracking-wide text-muted-foreground">{a.examKind}</span></TableCell>
                    <TableCell>{a.score != null ? `${a.score.toFixed(1)} / ${a.maxScore?.toFixed(1) ?? "—"}` : "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{a.submittedAt ? new Date(a.submittedAt).toLocaleString() : "In progress"}</TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            ) : <div className="p-6 text-muted-foreground">No exam attempts yet.</div>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="assignment">
          <Card><CardContent className="pt-6 space-y-4">
            <div><div className="text-xs text-muted-foreground">Current unit</div><div className="font-medium">{candidate.unitName ?? "Not assigned"}</div></div>
            <div className="flex gap-2 items-end">
              <div className="flex-1"><div className="text-xs text-muted-foreground mb-1">Assign to unit</div>
                <Select value={unitId} onValueChange={setUnitId}>
                  <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>{units?.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button onClick={() => unitId && assignMutation.mutate({ candidateId: id, data: { unitId: Number(unitId) } })} disabled={!unitId || assignMutation.isPending}>Assign</Button>
            </div>
            {user?.role === "admin" || user?.role === "exam_coordinator" ? (
              <>
                <AllocationOverride candidateId={id} />
                {/* Note: Fetching actual allocation from FastAPI backend inside the component */}
                <OfferLetterGenerator candidateId={id} />
              </>
            ) : null}
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
