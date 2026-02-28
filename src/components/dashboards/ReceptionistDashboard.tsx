import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, Users, Clock } from "lucide-react";
import { format } from "date-fns";

const ReceptionistDashboard = () => {
  const [todayAppts, setTodayAppts] = useState<any[]>([]);
  const [totalPatients, setTotalPatients] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const today = format(new Date(), "yyyy-MM-dd");
    const fetchData = async () => {
      const { data: appts } = await supabase
        .from("appointments")
        .select("*, patients(full_name), profiles!appointments_doctor_id_fkey(full_name)")
        .eq("appointment_date", today)
        .order("time_slot");
      setTodayAppts(appts || []);

      const { count: pCount } = await supabase.from("patients").select("*", { count: "exact", head: true });
      setTotalPatients(pCount ?? 0);

      const { count: pending } = await supabase.from("appointments").select("*", { count: "exact", head: true }).eq("status", "pending");
      setPendingCount(pending ?? 0);
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Receptionist Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Appointments</CardTitle>
            <CalendarDays className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{todayAppts.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Patients</CardTitle>
            <Users className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{totalPatients}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Approvals</CardTitle>
            <Clock className="h-5 w-5 text-warning" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{pendingCount}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Today's Schedule</CardTitle></CardHeader>
        <CardContent>
          {todayAppts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No appointments today</p>
          ) : (
            <div className="space-y-3">
              {todayAppts.map((appt) => (
                <div key={appt.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{(appt.patients as any)?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{appt.time_slot}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                    appt.status === "completed" ? "bg-success/10 text-success" :
                    appt.status === "confirmed" ? "bg-primary/10 text-primary" :
                    "bg-warning/10 text-warning"
                  }`}>
                    {appt.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReceptionistDashboard;
