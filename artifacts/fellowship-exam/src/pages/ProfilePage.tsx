import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, FileText, Star } from "lucide-react";

interface CandidateProfile {
  id: number;
  candidateCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  qualification: string | null;
  collegeName: string | null;
  address: string | null;
  status: string;
  unitName?: string | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  interview_completed: "bg-blue-100 text-blue-800",
  waitlisted: "bg-purple-100 text-purple-800",
  allocated: "bg-emerald-100 text-emerald-800",
};

export default function ProfilePage() {
  const { user } = useAuth();

  const { data: profile, isLoading, error } = useQuery<CandidateProfile>({
    queryKey: ["candidate-profile"],
    queryFn: () => api.get<CandidateProfile>("/candidates/me"),
  });

  if (isLoading) return <div className="p-6 text-center text-muted-foreground">Loading…</div>;

  if (error || !profile) {
    return (
      <div className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <User className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground text-sm">Your candidate profile has not been set up yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Please contact your exam coordinator.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const fields: [string, string | null][] = [
    ["Candidate Code", profile.candidateCode],
    ["Full Name", profile.fullName],
    ["Email", profile.email],
    ["Phone", profile.phone],
    ["Date of Birth", profile.dateOfBirth],
    ["Gender", profile.gender],
    ["Qualification", profile.qualification],
    ["College / Institution", profile.collegeName],
    ["Address", profile.address],
    ["Posted Unit", profile.unitName],
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="text-muted-foreground text-sm mt-1">Candidate: {profile.candidateCode}</p>
        </div>
        <Badge className={statusColors[profile.status] ?? ""} variant="secondary">
          {profile.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" /> Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {fields.map(([label, value]) => (
              <div key={label} className="flex justify-between border-b pb-2 last:border-0 text-sm">
                <span className="text-muted-foreground font-medium">{label}</span>
                <span className="text-right max-w-xs">{value ?? <span className="text-muted-foreground/50">—</span>}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100"><FileText className="h-5 w-5 text-blue-600" /></div>
            <div>
              <p className="font-semibold text-sm">Documents</p>
              <p className="text-xs text-muted-foreground">Manage uploaded documents</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100"><Star className="h-5 w-5 text-amber-600" /></div>
            <div>
              <p className="font-semibold text-sm">Speciality Preferences</p>
              <p className="text-xs text-muted-foreground">Set your preference order</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
