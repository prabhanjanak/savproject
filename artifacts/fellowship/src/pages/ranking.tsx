import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function RankingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [specialization, setSpecialization] = useState("");
  const [rankList, setRankList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!specialization) return;
    setLoading(true);
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch(`http://localhost:8000/api/rank-list/${specialization}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      setRankList(await res.json());
      toast({ title: "Rank list generated" });
    } else {
      toast({ variant: "destructive", title: "Failed to generate rank list" });
    }
    setLoading(false);
  };

  const handleRunAllocation = async () => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch("http://localhost:8000/api/allocation/run", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      toast({ title: "Allocation Engine completed successfully" });
      if (specialization) handleGenerate(); // refresh list
    }
  };

  const handleBulkGenerate = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("fellowship_token");
      const res = await fetch("http://localhost:8000/api/offer-letter/bulk", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Bulk_Offer_Letters.zip";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast({ title: "Bulk Offer Letters Downloaded" });
      } else {
        toast({ variant: "destructive", title: "Failed to generate bulk letters" });
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error" });
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    const headers = ["Rank", "Name", "Score", "Unit"];
    const csvContent = [
      headers.join(","),
      ...rankList.map(r => `${r.rank},"${r.name}",${r.score},"${r.unit}"`)
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `RankList_${specialization}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (user?.role !== "admin" && user?.role !== "exam_coordinator") {
    return <div className="p-8 text-center text-muted-foreground">Access denied.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Ranking & Allocation</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleBulkGenerate} disabled={loading}>Generate All Offer Letters (Zip)</Button>
          <Button variant="default" onClick={handleRunAllocation}>Run Allocation Engine</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generate Rank List</CardTitle>
        </CardHeader>
        <CardContent className="flex items-end gap-4">
          <div className="flex-1 max-w-sm">
            <div className="text-sm font-medium mb-1">Specialization</div>
            <Select value={specialization} onValueChange={setSpecialization}>
              <SelectTrigger><SelectValue placeholder="Select Specialization" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Retina">Retina</SelectItem>
                <SelectItem value="Cornea">Cornea</SelectItem>
                <SelectItem value="Glaucoma">Glaucoma</SelectItem>
                <SelectItem value="Pediatric">Pediatric</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleGenerate} disabled={!specialization || loading}>Generate</Button>
        </CardContent>
      </Card>

      {rankList.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{specialization} Rank List</CardTitle>
            <Button variant="outline" size="sm" onClick={downloadCSV}>Download CSV</Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Allocated Unit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rankList.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-bold">{r.rank}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.score}</TableCell>
                    <TableCell>
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs ${r.unit !== 'Unassigned' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {r.unit}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
