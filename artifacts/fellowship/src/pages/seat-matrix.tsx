import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function SeatMatrixPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [seats, setSeats] = useState<any[]>([]);
  const [unit, setUnit] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [seatCount, setSeatCount] = useState<number | string>("");

  const fetchSeats = async () => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch("http://localhost:8000/api/seats", {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      setSeats(await res.json());
    }
  };

  useEffect(() => {
    fetchSeats();
  }, []);

  const handleAdd = async () => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch("http://localhost:8000/api/seats", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ unit, specialization, seats: Number(seatCount) })
    });
    if (res.ok) {
      toast({ title: "Seat matrix entry added" });
      setUnit("");
      setSpecialization("");
      setSeatCount("");
      fetchSeats();
    }
  };

  const handleDelete = async (id: number) => {
    const token = localStorage.getItem("fellowship_token");
    const res = await fetch(`http://localhost:8000/api/seats/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      toast({ title: "Entry deleted" });
      fetchSeats();
    }
  };

  if (user?.role !== "admin" && user?.role !== "exam_coordinator") {
    return <div className="p-8 text-center text-muted-foreground">Access denied.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Seat Matrix</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Entry</CardTitle>
        </CardHeader>
        <CardContent className="flex items-end gap-4">
          <div className="flex-1">
            <div className="text-sm font-medium mb-1">Unit</div>
            <Input value={unit} onChange={e => setUnit(e.target.value)} placeholder="e.g. Bangalore" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium mb-1">Specialization</div>
            <Input value={specialization} onChange={e => setSpecialization(e.target.value)} placeholder="e.g. Retina" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium mb-1">Seats</div>
            <Input type="number" value={seatCount} onChange={e => setSeatCount(e.target.value)} placeholder="e.g. 2" />
          </div>
          <Button onClick={handleAdd} disabled={!unit || !specialization || !seatCount}>Add Entry</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>Seats Available</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {seats.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.unit}</TableCell>
                  <TableCell>{s.specialization}</TableCell>
                  <TableCell>{s.seats}</TableCell>
                  <TableCell>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(s.id)}>Delete</Button>
                  </TableCell>
                </TableRow>
              ))}
              {seats.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center p-6 text-muted-foreground">No entries found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
