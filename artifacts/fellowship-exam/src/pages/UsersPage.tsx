import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, UserPlus, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: number;
  email: string;
  fullName: string;
  role: string;
  active: boolean;
  unitId: number | null;
  unitName: string | null;
}

interface Unit { id: number; name: string; city: string; }

const roleColors: Record<string, string> = {
  super_admin:              "bg-red-100 text-red-800",
  program_admin:            "bg-orange-100 text-orange-800",
  central_exam_coordinator: "bg-blue-100 text-blue-800",
  unit_coordinator:         "bg-cyan-100 text-cyan-800",
  doctor:                   "bg-purple-100 text-purple-800",
  student:                  "bg-gray-100 text-gray-800",
};

const roleLabel: Record<string, string> = {
  super_admin:              "Super Admin",
  program_admin:            "Program Admin",
  central_exam_coordinator: "Central Exam Coordinator",
  unit_coordinator:         "Unit Coordinator",
  doctor:                   "Doctor / Interviewer",
  student:                  "Student / Candidate",
};

const ALL_ROLES: { value: string; label: string }[] = [
  { value: "program_admin",            label: "Program Admin" },
  { value: "central_exam_coordinator", label: "Central Exam Coordinator" },
  { value: "unit_coordinator",         label: "Unit Coordinator" },
  { value: "doctor",                   label: "Doctor / Interviewer" },
  { value: "student",                  label: "Student / Candidate" },
];

const COORDINATOR_ROLES: { value: string; label: string }[] = [
  { value: "central_exam_coordinator", label: "Central Exam Coordinator" },
  { value: "unit_coordinator",         label: "Unit Coordinator" },
  { value: "doctor",                   label: "Doctor / Interviewer" },
];

const UNIT_REQUIRED_ROLES = ["unit_coordinator", "doctor"];

export default function UsersPage() {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: "", email: "", password: "", role: "unit_coordinator", unitId: "",
  });

  const isSuperAdmin = me?.role === "super_admin";
  const isCoordinator = me?.role === "central_exam_coordinator";
  const availableRoles = isSuperAdmin ? ALL_ROLES : COORDINATOR_ROLES;
  const defaultRole = isSuperAdmin ? "unit_coordinator" : "unit_coordinator";

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get<User[]>("/users"),
  });

  const { data: units = [] } = useQuery<Unit[]>({
    queryKey: ["units"],
    queryFn: () => api.get<Unit[]>("/units"),
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof form) =>
      api.post<User>("/users", {
        ...data,
        unitId: data.unitId ? Number(data.unitId) : null,
      }),
    onSuccess: () => {
      toast({ title: "User created successfully" });
      qc.invalidateQueries({ queryKey: ["users"] });
      setAddOpen(false);
      setForm({ fullName: "", email: "", password: "", role: defaultRole, unitId: "" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      api.patch<User>(`/users/${id}`, { active }),
    onSuccess: () => { toast({ title: "User updated" }); qc.invalidateQueries({ queryKey: ["users"] }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const allRoles = Array.from(new Set(users.map((u) => u.role))).sort();

  const filtered = users.filter((u) => {
    const matchSearch =
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.unitName ?? "").toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const needsUnit = UNIT_REQUIRED_ROLES.includes(form.role);

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {filtered.length} of {users.length} users
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-2">
          <UserPlus className="h-4 w-4" /> Add User
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or unit…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-52">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {allRoles.map((r) => (
              <SelectItem key={r} value={r}>{roleLabel[r] ?? r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading users…</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Email</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Role</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Unit</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{u.fullName}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge className={roleColors[u.role] ?? "bg-gray-100 text-gray-800"} variant="secondary">
                          {roleLabel[u.role] ?? u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {u.unitName ? (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Building2 className="h-3 w-3 shrink-0" />
                            {u.unitName}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.active ? "default" : "secondary"} className="text-[10px]">
                          {u.active ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.role !== "super_admin" && (
                          <Button
                            variant="ghost" size="sm"
                            className={u.active ? "text-red-500 hover:text-red-600 h-7" : "text-green-600 hover:text-green-700 h-7"}
                            onClick={() => toggleActive.mutate({ id: u.id, active: !u.active })}
                          >
                            {u.active ? "Disable" : "Enable"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-muted-foreground">No users found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Role legend */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-medium text-foreground">Permissions:</p>
        <p>• <span className="font-medium">Super Admin</span> — full system access, create any user</p>
        <p>• <span className="font-medium">Program Admin</span> — manage programs, specialities, exams, rankings</p>
        <p>• <span className="font-medium">Central Exam Coordinator</span> — manage application forms, create coordinators &amp; doctors</p>
        <p>• <span className="font-medium">Unit Coordinator</span> — manage unit-level processes, candidates for their unit</p>
        <p>• <span className="font-medium">Doctor / Interviewer</span> — conduct interviews, score candidates</p>
      </div>

      {/* Add User Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add User</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                value={form.fullName}
                placeholder="Dr. First Last"
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="user@sankaraeye.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Password</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <Select
                value={form.role}
                onValueChange={(v) => setForm((f) => ({ ...f, role: v, unitId: "" }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {availableRoles.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {needsUnit && (
              <div className="space-y-1">
                <Label>
                  Assign to Unit {form.role === "unit_coordinator" && <span className="text-red-500">*</span>}
                </Label>
                <Select
                  value={form.unitId}
                  onValueChange={(v) => setForm((f) => ({ ...f, unitId: v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
                  <SelectContent>
                    {units.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.name} — {u.city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              disabled={
                !form.fullName || !form.email || !form.password ||
                (form.role === "unit_coordinator" && !form.unitId) ||
                addMutation.isPending
              }
              onClick={() => addMutation.mutate(form)}
            >
              {addMutation.isPending ? "Creating…" : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
