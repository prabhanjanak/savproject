import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { User, KeyRound, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CandidateProfile {
  id: number; candidateCode: string; fullName: string; email: string;
  phone: string | null; dateOfBirth: string | null; gender: string | null;
  qualification: string | null; collegeName: string | null; address: string | null;
  status: string; unitName?: string | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  interview_completed: "bg-blue-100 text-blue-800",
  waitlisted: "bg-purple-100 text-purple-800",
  allocated: "bg-emerald-100 text-emerald-800",
};

const roleLabel: Record<string, string> = {
  super_admin: "Super Admin",
  program_admin: "Program Admin",
  central_exam_coordinator: "Central Exam Coordinator",
  unit_coordinator: "Unit Coordinator",
  doctor: "Doctor / Interviewer",
  student: "Candidate",
};

function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reset = () => { setCurrent(""); setNewPw(""); setConfirm(""); setError(""); };

  const handleSubmit = async () => {
    setError("");
    if (newPw.length < 8) { setError("New password must be at least 8 characters"); return; }
    if (newPw !== confirm) { setError("Passwords do not match"); return; }
    if (newPw === current) { setError("New password must differ from current"); return; }
    setLoading(true);
    try {
      await api.post("/auth/change-password", { currentPassword: current, newPassword: newPw });
      await refreshUser();
      toast({ title: "Password changed successfully" });
      reset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onClose(); } }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" /> Change Password
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <div className="space-y-1.5">
            <Label>Current Password</Label>
            <div className="relative">
              <Input type={showCurrent ? "text" : "password"} value={current} onChange={(e) => setCurrent(e.target.value)} className="pr-10" />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowCurrent(!showCurrent)}>
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>New Password</Label>
            <div className="relative">
              <Input type={showNew ? "text" : "password"} placeholder="Min 8 characters" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="pr-10" />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowNew(!showNew)}>
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {newPw && (
              <div className="flex gap-1 mt-1">
                {[newPw.length >= 8, /[A-Z]/.test(newPw), /[0-9]/.test(newPw), /[^A-Za-z0-9]/.test(newPw)].map((ok, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${ok ? "bg-green-500" : "bg-muted"}`} />
                ))}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Confirm New Password</Label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {confirm && newPw && (
              <p className={`text-xs flex items-center gap-1 ${confirm === newPw ? "text-green-600" : "text-red-500"}`}>
                {confirm === newPw ? <><CheckCircle2 className="h-3 w-3" /> Passwords match</> : "Passwords do not match"}
              </p>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button disabled={loading || !current || !newPw || !confirm} onClick={handleSubmit}>
            {loading ? "Changing…" : "Change Password"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const { data: profile, isLoading, error } = useQuery<CandidateProfile>({
    queryKey: ["candidate-profile"],
    queryFn: () => api.get<CandidateProfile>("/candidates/me"),
    enabled: user?.role === "student",
    retry: false,
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="text-muted-foreground text-sm mt-1">{user?.email}</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => setChangePasswordOpen(true)}>
          <KeyRound className="h-4 w-4" /> Change Password
        </Button>
      </div>

      {/* Account info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" /> Account Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              ["Full Name", user?.fullName],
              ["Email", user?.email],
              ["Role", roleLabel[user?.role ?? ""] ?? user?.role],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b pb-2 last:border-0 text-sm">
                <span className="text-muted-foreground font-medium">{label}</span>
                <span className="text-right">{value ?? "—"}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Student: candidate profile */}
      {user?.role === "student" && (
        <>
          {isLoading && <div className="text-center text-muted-foreground py-6">Loading…</div>}
          {(error || !profile) && !isLoading && (
            <Card>
              <CardContent className="py-12 text-center">
                <User className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground text-sm">Candidate profile not set up yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Please contact your exam coordinator.</p>
              </CardContent>
            </Card>
          )}
          {profile && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">Candidate Details</CardTitle>
                  <Badge className={statusColors[profile.status] ?? ""} variant="secondary">
                    {profile.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    ["Candidate Code", profile.candidateCode],
                    ["Phone", profile.phone],
                    ["Date of Birth", profile.dateOfBirth],
                    ["Gender", profile.gender],
                    ["Qualification", profile.qualification],
                    ["College / Institution", profile.collegeName],
                    ["Address", profile.address],
                    ["Posted Unit", profile.unitName],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between border-b pb-2 last:border-0 text-sm">
                      <span className="text-muted-foreground font-medium">{label}</span>
                      <span className="text-right max-w-xs">{value ?? <span className="text-muted-foreground/50">—</span>}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <ChangePasswordDialog open={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} />
    </div>
  );
}
