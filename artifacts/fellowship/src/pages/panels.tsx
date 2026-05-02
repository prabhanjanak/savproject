import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, Stethoscope, RefreshCcw } from "lucide-react";

export default function PanelsPage() {
  const [panels, setPanels] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const [newPanel, setNewPanel] = useState({ specialization: "", room: "", time: "" });
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const token = localStorage.getItem("fellowship_token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [pRes, dRes, sRes] = await Promise.all([
        fetch("http://localhost:8000/api/panels", { headers }),
        fetch("http://localhost:8000/api/doctors", { headers }),
        fetch("http://localhost:8000/api/students", { headers }),
      ]);
      if (pRes.ok) setPanels(await pRes.json());
      if (dRes.ok) setDoctors(await dRes.json());
      if (sRes.ok) setStudents(await sRes.json());
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Failed to load data" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleCreatePanel = async () => {
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch("http://localhost:8000/api/panels", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          specialization: newPanel.specialization,
          room: newPanel.room,
          time: new Date(newPanel.time).toISOString(),
        })
      });
      if (res.ok) {
        toast({ title: "Panel created" });
        setNewPanel({ specialization: "", room: "", time: "" });
        setIsCreateOpen(false);
        fetchAll();
      } else {
        const err = await res.json();
        throw new Error(err.detail || "Failed to create");
      }
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error creating panel", description: e.message });
    }
  };

  const handleUpdateStatus = async (panelId: number, studentId: number, status: string) => {
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/panels/${panelId}/students/${studentId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast({ title: "Status updated" });
        fetchAll();
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error updating status" });
    }
  };

  const AssignDoctorsDialog = ({ panel }: { panel: any }) => {
    const [selectedIds, setSelectedIds] = useState<number[]>(panel.doctors.map((d: any) => d.id));
    const [open, setOpen] = useState(false);

    const handleAssign = async () => {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/panels/${panel.id}/doctors`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctor_ids: selectedIds })
      });
      if (res.ok) {
        toast({ title: "Doctors assigned" });
        setOpen(false);
        fetchAll();
      }
    };

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-full justify-start"><Stethoscope className="mr-2 h-4 w-4" /> Assign Doctors</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Doctors to {panel.room}</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
            {doctors.map(d => (
              <div key={d.id} className="flex items-center space-x-2">
                <Checkbox 
                  id={`doc-${panel.id}-${d.id}`} 
                  checked={selectedIds.includes(d.id)} 
                  onCheckedChange={(checked) => {
                    if (checked) setSelectedIds([...selectedIds, d.id]);
                    else setSelectedIds(selectedIds.filter(id => id !== d.id));
                  }}
                />
                <Label htmlFor={`doc-${panel.id}-${d.id}`}>{d.name} <span className="text-muted-foreground text-xs">({d.specializations || "General"})</span></Label>
              </div>
            ))}
          </div>
          <DialogFooter><Button onClick={handleAssign}>Save Assignments</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  const AssignStudentsDialog = ({ panel }: { panel: any }) => {
    const [selectedIds, setSelectedIds] = useState<number[]>(panel.students.map((s: any) => s.id));
    const [open, setOpen] = useState(false);

    const handleAssign = async () => {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch(`http://localhost:8000/api/panels/${panel.id}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ student_ids: selectedIds })
      });
      if (res.ok) {
        toast({ title: "Students assigned" });
        setOpen(false);
        fetchAll();
      }
    };

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-full justify-start"><Users className="mr-2 h-4 w-4" /> Assign Students</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Students to {panel.room}</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
            {students.map(s => (
              <div key={s.id} className="flex items-center space-x-2">
                <Checkbox 
                  id={`stu-${panel.id}-${s.id}`} 
                  checked={selectedIds.includes(s.id)} 
                  onCheckedChange={(checked) => {
                    if (checked) setSelectedIds([...selectedIds, s.id]);
                    else setSelectedIds(selectedIds.filter(id => id !== s.id));
                  }}
                />
                <Label htmlFor={`stu-${panel.id}-${s.id}`}>{s.name} <span className="text-muted-foreground text-xs">({s.specialization})</span></Label>
              </div>
            ))}
          </div>
          <DialogFooter><Button onClick={handleAssign}>Save Assignments</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Interview Panels</h1>
          <p className="text-muted-foreground">Manage panels, assign doctors, and track interviews live.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchAll} disabled={loading}><RefreshCcw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh Live View</Button>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Create Panel</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create New Panel</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Specialization</Label>
                  <Input value={newPanel.specialization} onChange={(e) => setNewPanel({...newPanel, specialization: e.target.value})} placeholder="e.g. Retina" />
                </div>
                <div className="space-y-2">
                  <Label>Room Number / Name</Label>
                  <Input value={newPanel.room} onChange={(e) => setNewPanel({...newPanel, room: e.target.value})} placeholder="e.g. Room 302" />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input type="datetime-local" value={newPanel.time} onChange={(e) => setNewPanel({...newPanel, time: e.target.value})} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreatePanel}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && panels.length === 0 ? (
        <div className="text-muted-foreground animate-pulse">Loading panels...</div>
      ) : panels.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground">No panels created yet.</CardContent></Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {panels.map((panel) => (
            <Card key={panel.id} className="flex flex-col">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle>{panel.room} <span className="text-sm font-normal text-muted-foreground float-right">{new Date(panel.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></CardTitle>
                <CardDescription>{panel.specialization}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pt-4 space-y-6">
                
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground flex justify-between items-center">
                    Doctors ({panel.doctors.length})
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {panel.doctors.map((d: any) => (
                      <span key={d.id} className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                        {d.name}
                      </span>
                    ))}
                  </div>
                  <AssignDoctorsDialog panel={panel} />
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground flex justify-between items-center">
                    Students ({panel.students.length})
                  </h4>
                  <AssignStudentsDialog panel={panel} />
                  
                  {panel.students.length > 0 && (
                    <div className="border rounded-md mt-2 max-h-[250px] overflow-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {panel.students.map((stu: any) => (
                            <TableRow key={stu.id}>
                              <TableCell className="font-medium text-xs">{stu.name}</TableCell>
                              <TableCell>
                                <Select 
                                  value={stu.status} 
                                  onValueChange={(val) => handleUpdateStatus(panel.id, stu.id, val)}
                                >
                                  <SelectTrigger className={`h-7 text-xs ${stu.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : stu.status === 'Engaged' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-gray-50'}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Pending">Pending</SelectItem>
                                    <SelectItem value="Engaged">Engaged</SelectItem>
                                    <SelectItem value="Completed">Completed</SelectItem>
                                  </SelectContent>
                                </Select>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>

              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
