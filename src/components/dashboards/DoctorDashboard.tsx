import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, Pill, CheckCircle } from "lucide-react";
import { format } from "date-fns";

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [todayAppts, setTodayAppts] = useState<any[]>([]);
  const [monthlyStats, setMonthlyStats] = useState({ completed: 0, prescriptions: 0 });

  useEffect(() => {
    if (!user) return;
    const today = format(new Date(), "yyyy-MM-dd");

    const fetch = async () => {
      const { data: appts } = await supabase
        .from("appointments")
        .select("*, patients(full_name)")
        .eq("doctor_id", user.id)
        .eq("appointment_date", today)
        .order("time_slot");

      setTodayAppts(appts || []);

      const startOfMonth = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd");
      const { count: completed } = await supabase
        .from("appointments")
        .select("*", { count: "exact", head: true })
        .eq("doctor_id", user.id)
        .eq("status", "completed")
        .gte("appointment_date", startOfMonth);

      const { count: rxCount } = await supabase
        .from("prescriptions")
        .select("*", { count: "exact", head: true })
        .eq("doctor_id", user.id)
        .gte("created_at", startOfMonth);

      setMonthlyStats({ completed: completed ?? 0, prescriptions: rxCount ?? 0 });
    };
    fetch();
  }, [user]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Doctor Dashboard</h1>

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
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed (Month)</CardTitle>
            <CheckCircle className="h-5 w-5 text-success" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{monthlyStats.completed}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Prescriptions (Month)</CardTitle>
            <Pill className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{monthlyStats.prescriptions}</div></CardContent>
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

export default DoctorDashboard;
