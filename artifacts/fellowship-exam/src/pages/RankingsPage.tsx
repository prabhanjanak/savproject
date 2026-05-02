import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Trophy } from "lucide-react";

interface Program { id: number; name: string; code: string; }
interface CandidateRank {
  candidateId: number;
  candidateCode: string;
  fullName: string;
  mcqScore: number;
  psychometricScore: number;
  interviewScore: number;
  totalScore: number;
  rank: number;
}

export default function RankingsPage() {
  const [selectedProgram, setSelectedProgram] = useState<string>("");

  const { data: programs = [] } = useQuery<Program[]>({
    queryKey: ["programs"],
    queryFn: () => api.get<Program[]>("/programs"),
  });

  const { data: rankings = [], isLoading } = useQuery<CandidateRank[]>({
    queryKey: ["rankings", selectedProgram],
    queryFn: () => api.get<CandidateRank[]>(`/rankings?programId=${selectedProgram}`),
    enabled: !!selectedProgram,
  });

  const medalColors = ["text-yellow-500", "text-gray-400", "text-amber-600"];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Rankings</h1>
          <p className="text-muted-foreground text-sm mt-1">Merit-based candidate rankings by program</p>
        </div>
      </div>

      <div className="max-w-xs">
        <Select value={selectedProgram} onValueChange={setSelectedProgram}>
          <SelectTrigger>
            <SelectValue placeholder="Select a program…" />
          </SelectTrigger>
          <SelectContent>
            {programs.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedProgram ? (
        <div className="text-center py-12">
          <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">Select a program to view rankings</p>
        </div>
      ) : isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Computing rankings…</div>
      ) : rankings.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No candidates with scores for this program</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" />
              {rankings.length} candidates ranked
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground w-12">Rank</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Candidate</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">MCQ</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Psychometric</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Interview</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rankings.map((r, idx) => (
                    <tr key={r.candidateId} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <span className={`font-bold text-lg ${medalColors[idx] ?? "text-foreground"}`}>
                          #{r.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{r.fullName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{r.candidateCode}</p>
                      </td>
                      <td className="px-4 py-3 text-right">{r.mcqScore.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right">{r.psychometricScore.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right">{r.interviewScore.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge className="bg-primary/10 text-primary font-bold">{r.totalScore.toFixed(1)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
