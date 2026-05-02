import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListMyInterviewAssignments,
  useSubmitInterviewScore,
  getListMyInterviewAssignmentsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClipboardCheck, Users, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DoctorContext {
  is_panel_doctor: boolean;
  has_allocated_students: boolean;
}

export default function DoctorPage() {
  const [context, setContext] = useState<DoctorContext | null>(null);
  const [panels, setPanels] = useState<any[]>([]);
  const [loadingContext, setLoadingContext] = useState(true);
  const { toast } = useToast();

  const fetchContextAndPanels = async () => {
    setLoadingContext(true);
    try {
      const token = localStorage.getItem("fellowship_token");
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };

      const [ctxRes, pRes] = await Promise.all([
        fetch("http://localhost:8000/api/doctor/context", { headers }),
        fetch("http://localhost:8000/api/panels", { headers })
      ]);

      if (ctxRes.ok) setContext(await ctxRes.json());
      if (pRes.ok) setPanels(await pRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingContext(false);
    }
  };

  useEffect(() => {
    fetchContextAndPanels();
  }, []);

  const handleUpdateStatus = async (panelId: number, studentId: number, status: string) => {
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/panels/${panelId}/students/${studentId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast({ title: "Status updated to " + status });
        fetchContextAndPanels();
      } else {
        toast({ variant: "destructive", title: "Failed to update status" });
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error updating status" });
    }
  };

  const queryClient = useQueryClient();
  const [target, setTarget] = useState<{ candidateId: number; candidateName: string } | null>(null);
  const [score, setScore] = useState<number>(7);
  const [remarks, setRemarks] = useState("");

  const submitMutation = useSubmitInterviewScore({
    mutation: {
      onSuccess: () => {
        setTarget(null); setScore(7); setRemarks("");
        toast({ title: "Score submitted" });
      },
    },
  });

  if (loadingContext) return <div className="p-6 text-muted-foreground animate-pulse">Loading doctor profile...</div>;

  const defaultTab = context?.is_panel_doctor ? "panel" : context?.has_allocated_students ? "students" : "default";

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-wider text-orange-600 font-semibold">Doctor Dashboard</div>
        <h1 className="text-3xl font-bold tracking-tight mt-1">Welcome, Doctor</h1>
        <p className="text-muted-foreground">Manage your assignments and students.</p>
      </div>

      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="mb-4">
          {context?.is_panel_doctor && <TabsTrigger value="panel"><ClipboardCheck className="w-4 h-4 mr-2" /> Panel Duties</TabsTrigger>}
          {context?.has_allocated_students && <TabsTrigger value="students"><Users className="w-4 h-4 mr-2" /> My Students</TabsTrigger>}
          {!context?.is_panel_doctor && !context?.has_allocated_students && <TabsTrigger value="default"><Activity className="w-4 h-4 mr-2" /> Dashboard</TabsTrigger>}
        </TabsList>

        {context?.is_panel_doctor && (
          <TabsContent value="panel">
            {panels.length === 0 ? (
              <Card><CardContent className="p-6 text-muted-foreground">You are not assigned to any panels currently.</CardContent></Card>
            ) : (
              <div className="grid gap-6">
                {panels.map(panel => (
                  <Card key={panel.id}>
                    <CardHeader className="bg-muted/30 pb-4">
                      <CardTitle>{panel.room} <span className="text-sm font-normal text-muted-foreground float-right">{new Date(panel.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></CardTitle>
                      <CardDescription>{panel.specialization}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                      <h4 className="text-sm font-semibold text-muted-foreground">Assigned Candidates</h4>
                      {panel.students.length > 0 ? (
                        <div className="border rounded-md max-h-[400px] overflow-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Candidate</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {panel.students.map((stu: any) => (
                                <TableRow key={stu.id}>
                                  <TableCell className="font-medium">{stu.name}</TableCell>
                                  <TableCell>
                                    <Select 
                                      value={stu.status} 
                                      onValueChange={(val) => handleUpdateStatus(panel.id, stu.id, val)}
                                    >
                                      <SelectTrigger className={`h-8 w-32 text-xs ${stu.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : stu.status === 'Engaged' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-gray-50'}`}>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Pending">Pending</SelectItem>
                                        <SelectItem value="Engaged">Engaged</SelectItem>
                                        <SelectItem value="Completed">Completed</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </TableCell>
                                  <TableCell className="text-right">
                                     <Button size="sm" onClick={() => { setTarget({ candidateId: stu.id, candidateName: stu.name }); setScore(7); setRemarks(""); }}>Score</Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-sm">No candidates assigned to this panel yet.</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        )}

        {context?.has_allocated_students && (
          <TabsContent value="students">
            <Card>
              <CardHeader>
                <CardTitle>My Allocated Students</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>This is a placeholder for your allocated students list. You can view their progress, details, and feedback here.</p>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {!context?.is_panel_doctor && !context?.has_allocated_students && (
          <TabsContent value="default">
            <Card>
              <CardHeader>
                <CardTitle>No Active Assignments</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>You currently do not have any active panel assignments or allocated students. Please contact the coordinator if you believe this is a mistake.</p>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={!!target} onOpenChange={(v) => !v && setTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Score: {target?.candidateName}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Score: <span className="text-2xl font-bold text-orange-700 ml-2">{score.toFixed(1)}</span> / 10</Label>
              <Slider min={0} max={10} step={0.5} value={[score]} onValueChange={(v) => setScore(v[0] ?? 0)} className="mt-2" />
            </div>
            <div>
              <Label>Remarks</Label>
              <Textarea rows={4} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Clinical knowledge, communication, attitude…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTarget(null)}>Cancel</Button>
            <Button onClick={() => target && submitMutation.mutate({ data: { candidateId: target.candidateId, score, remarks } })} disabled={submitMutation.isPending}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
