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
import { Plus, Search } from "lucide-react";
import { format } from "date-fns";

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00",
];

const Appointments = () => {
  const { user, role } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ patient_id: "", doctor_id: "", appointment_date: "", time_slot: "", notes: "" });
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    const { data: appts } = await supabase
      .from("appointments")
      .select("*, patients(full_name), profiles!appointments_doctor_id_fkey(full_name)")
      .order("appointment_date", { ascending: false });
    setAppointments(appts || []);

    if (role !== "patient") {
      const { data: pts } = await supabase.from("patients").select("id, full_name").order("full_name");
      setPatients(pts || []);

      const { data: docRoles } = await supabase.from("user_roles").select("user_id").eq("role", "doctor");
      if (docRoles && docRoles.length > 0) {
        const docIds = docRoles.map((d) => d.user_id);
        const { data: docProfiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", docIds);
        setDoctors(docProfiles || []);
      }
    }
  };

  useEffect(() => { fetchData(); }, [role]);

  const filtered = appointments.filter((a) =>
    (a.patients as any)?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    a.status?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    // Check availability
    const { data: existing } = await supabase
      .from("appointments")
      .select("id")
      .eq("doctor_id", form.doctor_id)
      .eq("appointment_date", form.appointment_date)
      .eq("time_slot", form.time_slot)
      .neq("status", "cancelled");

    if (existing && existing.length > 0) {
      toast({ title: "Time slot unavailable", description: "This doctor already has an appointment at this time.", variant: "destructive" });
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("appointments").insert({
      patient_id: form.patient_id,
      doctor_id: form.doctor_id,
      appointment_date: form.appointment_date,
      time_slot: form.time_slot,
      notes: form.notes,
      created_by: user.id,
    });

    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
    else { toast({ title: "Appointment booked" }); setDialogOpen(false); setForm({ patient_id: "", doctor_id: "", appointment_date: "", time_slot: "", notes: "" }); fetchData(); }
    setLoading(false);
  };

  const updateStatus = async (id: string, status: "pending" | "confirmed" | "completed" | "cancelled") => {
    const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else { toast({ title: `Appointment ${status}` }); fetchData(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Appointments</h1>
        {role !== "patient" && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Book Appointment</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Book Appointment</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Patient</Label>
                  <Select value={form.patient_id} onValueChange={(v) => setForm({ ...form, patient_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                    <SelectContent>{patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Doctor</Label>
                  <Select value={form.doctor_id} onValueChange={(v) => setForm({ ...form, doctor_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                    <SelectContent>{doctors.map((d) => <SelectItem key={d.user_id} value={d.user_id}>Dr. {d.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} required min={format(new Date(), "yyyy-MM-dd")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Time Slot</Label>
                    <Select value={form.time_slot} onValueChange={(v) => setForm({ ...form, time_slot: v })}>
                      <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                      <SelectContent>{TIME_SLOTS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Booking..." : "Book Appointment"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search appointments..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                {role !== "patient" && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No appointments found</TableCell></TableRow>
              ) : (
                filtered.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{(a.patients as any)?.full_name}</TableCell>
                    <TableCell>Dr. {(a.profiles as any)?.full_name}</TableCell>
                    <TableCell>{a.appointment_date}</TableCell>
                    <TableCell>{a.time_slot}</TableCell>
                    <TableCell>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        a.status === "completed" ? "bg-success/10 text-success" :
                        a.status === "confirmed" ? "bg-primary/10 text-primary" :
                        a.status === "cancelled" ? "bg-destructive/10 text-destructive" :
                        "bg-warning/10 text-warning"
                      }`}>{a.status}</span>
                    </TableCell>
                    {role !== "patient" && (
                      <TableCell className="text-right space-x-1">
                        {a.status === "pending" && <Button size="sm" variant="outline" onClick={() => updateStatus(a.id, "confirmed")}>Confirm</Button>}
                        {a.status === "confirmed" && <Button size="sm" variant="outline" onClick={() => updateStatus(a.id, "completed")}>Complete</Button>}
                        {a.status !== "cancelled" && a.status !== "completed" && <Button size="sm" variant="ghost" onClick={() => updateStatus(a.id, "cancelled")}>Cancel</Button>}
                      </TableCell>
                    )}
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

export default Appointments;
