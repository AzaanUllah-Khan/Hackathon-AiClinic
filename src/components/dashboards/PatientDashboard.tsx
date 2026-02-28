import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, Pill, FileText } from "lucide-react";

const PatientDashboard = () => {
  const { profile } = useAuth();
  const [upcomingAppts, setUpcomingAppts] = useState<any[]>([]);
  const [prescriptionCount, setPrescriptionCount] = useState(0);

  useEffect(() => {
    if (!profile?.email) return;
    const fetchData = async () => {
      // Find patient record by email
      const { data: patientRecords } = await supabase
        .from("patients")
        .select("id")
        .eq("email", profile.email);

      if (!patientRecords || patientRecords.length === 0) return;
      const patientIds = patientRecords.map((p) => p.id);

      const { data: appts } = await supabase
        .from("appointments")
        .select("*, profiles!appointments_doctor_id_fkey(full_name)")
        .in("patient_id", patientIds)
        .gte("appointment_date", new Date().toISOString().split("T")[0])
        .order("appointment_date")
        .limit(5);
      setUpcomingAppts(appts || []);

      const { count } = await supabase
        .from("prescriptions")
        .select("*", { count: "exact", head: true })
        .in("patient_id", patientIds);
      setPrescriptionCount(count ?? 0);
    };
    fetchData();
  }, [profile]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming Appointments</CardTitle>
            <CalendarDays className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{upcomingAppts.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Prescriptions</CardTitle>
            <Pill className="h-5 w-5 text-accent" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{prescriptionCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Medical Records</CardTitle>
            <FileText className="h-5 w-5 text-warning" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">—</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Upcoming Appointments</CardTitle></CardHeader>
        <CardContent>
          {upcomingAppts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming appointments</p>
          ) : (
            <div className="space-y-3">
              {upcomingAppts.map((appt) => (
                <div key={appt.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">Dr. {(appt.profiles as any)?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{appt.appointment_date} at {appt.time_slot}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                    appt.status === "confirmed" ? "bg-primary/10 text-primary" : "bg-warning/10 text-warning"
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

export default PatientDashboard;
