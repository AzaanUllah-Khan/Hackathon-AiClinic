import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Plus, Search, Download, Trash2 } from "lucide-react";
import { format } from "date-fns";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

const Prescriptions = () => {
  const { user, role } = useAuth();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ patient_id: "", instructions: "", notes: "" });
  const [medicines, setMedicines] = useState<Medicine[]>([{ name: "", dosage: "", frequency: "", duration: "" }]);

  const fetchData = async () => {
    const { data } = await supabase
      .from("prescriptions")
      .select("*, patients(full_name), profiles!prescriptions_doctor_id_fkey(full_name)")
      .order("created_at", { ascending: false });
    setPrescriptions(data || []);

    if (role === "doctor" || role === "admin") {
      const { data: pts } = await supabase.from("patients").select("id, full_name").order("full_name");
      setPatients(pts || []);
    }
  };

  useEffect(() => { fetchData(); }, [role]);

  const filtered = prescriptions.filter((p) =>
    (p.patients as any)?.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  const addMedicine = () => setMedicines([...medicines, { name: "", dosage: "", frequency: "", duration: "" }]);
  const removeMedicine = (i: number) => setMedicines(medicines.filter((_, idx) => idx !== i));
  const updateMedicine = (i: number, field: keyof Medicine, value: string) => {
    const updated = [...medicines];
    updated[i] = { ...updated[i], [field]: value };
    setMedicines(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    const validMeds = medicines.filter((m) => m.name.trim());
    if (validMeds.length === 0) {
      toast({ title: "Add at least one medicine", variant: "destructive" });
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("prescriptions").insert([{
      patient_id: form.patient_id,
      doctor_id: user.id,
      medicines: validMeds as unknown as import("@/integrations/supabase/types").Json,
      instructions: form.instructions,
      notes: form.notes,
    }]);

    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
    else {
      toast({ title: "Prescription created" });
      setDialogOpen(false);
      setForm({ patient_id: "", instructions: "", notes: "" });
      setMedicines([{ name: "", dosage: "", frequency: "", duration: "" }]);
      fetchData();
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Prescriptions</h1>
        {(role === "doctor" || role === "admin") && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Prescription</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Prescription</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Patient</Label>
                  <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                    <SelectContent>{patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">Medicines</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addMedicine}><Plus className="mr-1 h-3 w-3" />Add</Button>
                  </div>
                  {medicines.map((med, i) => (
                    <div key={i} className="grid grid-cols-5 gap-2 items-end">
                      <div className="space-y-1">
                        <Label className="text-xs">Name</Label>
                        <Input value={med.name} onChange={(e) => updateMedicine(i, "name", e.target.value)} placeholder="Medicine" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Dosage</Label>
                        <Input value={med.dosage} onChange={(e) => updateMedicine(i, "dosage", e.target.value)} placeholder="500mg" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Frequency</Label>
                        <Input value={med.frequency} onChange={(e) => updateMedicine(i, "frequency", e.target.value)} placeholder="2x daily" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Duration</Label>
                        <Input value={med.duration} onChange={(e) => updateMedicine(i, "duration", e.target.value)} placeholder="7 days" />
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeMedicine(i)} disabled={medicines.length === 1}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <Label>Instructions</Label>
                  <Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} rows={2} placeholder="Take after meals..." />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creating..." : "Create Prescription"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search prescriptions..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Medicines</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No prescriptions found</TableCell></TableRow>
              ) : (
                filtered.map((rx) => (
                  <TableRow key={rx.id}>
                    <TableCell className="font-medium">{(rx.patients as any)?.full_name}</TableCell>
                    <TableCell>Dr. {(rx.profiles as any)?.full_name}</TableCell>
                    <TableCell>{(rx.medicines as Medicine[])?.length || 0} items</TableCell>
                    <TableCell>{format(new Date(rx.created_at), "PP")}</TableCell>
                    <TableCell className="text-right">
                      {rx.pdf_url && (
                        <Button variant="ghost" size="icon" asChild>
                          <a href={rx.pdf_url} target="_blank" rel="noopener noreferrer"><Download className="h-4 w-4" /></a>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Prescriptions;
