import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, UserPlus, Eye, FolderOpen, ExternalLink, Upload, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CandidateDocument {
  id: number;
  docType: string;
  fileName: string;
  fileUrl: string | null;
}

interface Candidate {
  id: number;
  candidateCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  unitId: number | null;
  unitName?: string | null;
  gender?: string | null;
  qualification?: string | null;
  specializations: string[];
  documents: CandidateDocument[];
  createdAt?: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  interview_completed: "bg-blue-100 text-blue-800",
  waitlisted: "bg-purple-100 text-purple-800",
  allocated: "bg-emerald-100 text-emerald-800",
};

const DOC_LABELS: Record<string, string> = {
  LOR1: "LOR 1",
  LOR2: "LOR 2",
  PAYMENT: "Payment Proof",
  PHOTO: "Passport Photo",
};

const SPEC_COLORS: Record<string, string> = {
  "IOL Fellowship": "bg-blue-100 text-blue-800",
  "Cornea": "bg-cyan-100 text-cyan-800",
  "Glaucoma": "bg-indigo-100 text-indigo-800",
  "Oculoplasty": "bg-pink-100 text-pink-800",
  "Pediatric Ophthalmology": "bg-orange-100 text-orange-800",
  "Phaco Refractive": "bg-violet-100 text-violet-800",
  "Medical Retina": "bg-red-100 text-red-800",
  "Vitreo Retina": "bg-rose-100 text-rose-800",
};

export default function CandidatesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [specFilter, setSpecFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [viewCandidate, setViewCandidate] = useState<Candidate | null>(null);
  const [docsCandidate, setDocsCandidate] = useState<Candidate | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", gender: "", qualification: "", collegeName: "", address: "",
  });

  const { data: candidates = [], isLoading } = useQuery<Candidate[]>({
    queryKey: ["candidates"],
    queryFn: () => api.get<Candidate[]>("/candidates"),
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof form) => api.post<Candidate>("/candidates", data),
    onSuccess: () => {
      toast({ title: "Candidate registered" });
      qc.invalidateQueries({ queryKey: ["candidates"] });
      setAddOpen(false);
      setForm({ fullName: "", email: "", phone: "", gender: "", qualification: "", collegeName: "", address: "" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch<Candidate>(`/candidates/${id}`, { status }),
    onSuccess: () => { toast({ title: "Status updated" }); qc.invalidateQueries({ queryKey: ["candidates"] }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleImportExcel = async () => {
    setImportLoading(true);
    try {
      const result = await api.post<{
        success: boolean; totalRowsInExcel: number; uniqueCandidates: number;
        inserted: number; updated: number; skipped: number;
      }>("/import/excel", {});
      toast({
        title: "Import complete",
        description: `${result.inserted} new, ${result.updated} updated from ${result.uniqueCandidates} unique candidates (${result.totalRowsInExcel} rows in Excel)`,
      });
      qc.invalidateQueries({ queryKey: ["candidates"] });
    } catch (e) {
      toast({ title: "Import failed", description: (e as Error).message, variant: "destructive" });
    } finally {
      setImportLoading(false);
    }
  };

  // Collect all unique specializations for the filter
  const allSpecs = Array.from(new Set(candidates.flatMap((c) => c.specializations))).sort();

  const filtered = candidates.filter((c) => {
    const matchSearch =
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.candidateCode.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchSpec = specFilter === "all" || c.specializations.includes(specFilter);
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchSpec && matchStatus;
  });

  const canManage = user?.role === "super_admin" || user?.role === "program_admin";
  const isSuperAdmin = user?.role === "super_admin";

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Candidates</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {filtered.length} of {candidates.length} candidates
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {isSuperAdmin && (
            <Button
              variant="outline"
              className="gap-2"
              onClick={handleImportExcel}
              disabled={importLoading}
            >
              <Upload className="h-4 w-4" />
              {importLoading ? "Importing…" : "Import from Excel"}
            </Button>
          )}
          {canManage && (
            <Button onClick={() => setAddOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" /> Add Candidate
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, code, or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={specFilter} onValueChange={setSpecFilter}>
          <SelectTrigger className="w-52">
            <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="All specializations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All specializations</SelectItem>
            {allSpecs.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {["pending", "approved", "rejected", "interview_completed", "waitlisted", "allocated"].map((s) => (
              <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading candidates…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No candidates found</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Code</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Email / Phone</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Specialization(s)</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.candidateCode}</td>
                      <td className="px-4 py-3 font-medium max-w-36 truncate">{c.fullName}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs text-muted-foreground">{c.email}</div>
                        {c.phone && <div className="text-xs mt-0.5">{c.phone}</div>}
                      </td>
                      <td className="px-4 py-3 max-w-52">
                        <div className="flex flex-wrap gap-1">
                          {c.specializations.length === 0 ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            c.specializations.map((s) => (
                              <span
                                key={s}
                                className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-medium ${SPEC_COLORS[s] ?? "bg-gray-100 text-gray-700"}`}
                              >
                                {s}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {canManage ? (
                          <Select
                            value={c.status}
                            onValueChange={(v) => updateStatus.mutate({ id: c.id, status: v })}
                          >
                            <SelectTrigger className="h-7 w-40 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {["pending", "approved", "rejected", "interview_completed", "waitlisted", "allocated"].map((s) => (
                                <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge className={statusColors[c.status] ?? ""} variant="secondary">
                            {c.status.replace(/_/g, " ")}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {c.documents.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 text-xs"
                              onClick={() => setDocsCandidate(c)}
                              title="View Google Drive documents"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              Docs
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setViewCandidate(c)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents Dialog */}
      <Dialog open={!!docsCandidate} onOpenChange={() => setDocsCandidate(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              Documents — {docsCandidate?.fullName}
            </DialogTitle>
          </DialogHeader>
          {docsCandidate && (
            <div className="space-y-2">
              {docsCandidate.documents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No documents uploaded</p>
              ) : (
                docsCandidate.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                  >
                    <div>
                      <p className="text-sm font-medium">{DOC_LABELS[doc.docType] ?? doc.docType}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-60">{doc.fileName}</p>
                    </div>
                    {doc.fileUrl ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs shrink-0"
                        onClick={() => window.open(doc.fileUrl!, "_blank")}
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">No link</span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Candidate Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Register Candidate</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            {[
              { field: "fullName", label: "Full Name", placeholder: "Dr. John Smith" },
              { field: "email", label: "Email", placeholder: "candidate@example.com" },
              { field: "phone", label: "Phone", placeholder: "+91 9876543210" },
              { field: "qualification", label: "Qualification", placeholder: "MBBS, MS Ophthalmology" },
              { field: "collegeName", label: "College/Institution", placeholder: "" },
              { field: "address", label: "Address", placeholder: "" },
            ].map(({ field, label, placeholder }) => (
              <div key={field} className="space-y-1">
                <Label>{label}</Label>
                <Input
                  placeholder={placeholder}
                  value={form[field as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                />
              </div>
            ))}
            <div className="space-y-1">
              <Label>Gender</Label>
              <Select value={form.gender} onValueChange={(v) => setForm((f) => ({ ...f, gender: v }))}>
                <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={() => addMutation.mutate(form)} disabled={addMutation.isPending || !form.fullName || !form.email}>
              {addMutation.isPending ? "Registering…" : "Register"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Candidate Dialog */}
      <Dialog open={!!viewCandidate} onOpenChange={() => setViewCandidate(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Candidate Details</DialogTitle></DialogHeader>
          {viewCandidate && (
            <div className="space-y-3 text-sm">
              {[
                ["Code", viewCandidate.candidateCode],
                ["Name", viewCandidate.fullName],
                ["Email", viewCandidate.email],
                ["Phone", viewCandidate.phone ?? "—"],
                ["Gender", viewCandidate.gender ?? "—"],
                ["Qualification", viewCandidate.qualification ?? "—"],
                ["Status", viewCandidate.status.replace(/_/g, " ")],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b pb-2 last:border-0">
                  <span className="font-medium text-muted-foreground">{k}</span>
                  <span className="text-right">{v}</span>
                </div>
              ))}
              {viewCandidate.specializations.length > 0 && (
                <div className="border-b pb-2">
                  <span className="font-medium text-muted-foreground block mb-1.5">Specialization(s)</span>
                  <div className="flex flex-wrap gap-1">
                    {viewCandidate.specializations.map((s) => (
                      <span
                        key={s}
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${SPEC_COLORS[s] ?? "bg-gray-100 text-gray-700"}`}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {viewCandidate.documents.length > 0 && (
                <div>
                  <span className="font-medium text-muted-foreground block mb-1.5">Documents</span>
                  <div className="space-y-1.5">
                    {viewCandidate.documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between">
                        <span className="text-xs">{DOC_LABELS[doc.docType] ?? doc.docType}</span>
                        {doc.fileUrl ? (
                          <Button
                            size="sm"
                            variant="link"
                            className="h-auto p-0 text-xs gap-1"
                            onClick={() => window.open(doc.fileUrl!, "_blank")}
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open in Drive
                          </Button>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
