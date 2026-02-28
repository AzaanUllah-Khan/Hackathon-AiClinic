import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Stethoscope, CalendarDays, DollarSign } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(199,89%,48%)", "hsl(172,66%,50%)", "hsl(38,92%,50%)", "hsl(0,84%,60%)", "hsl(142,71%,45%)"];

const AdminDashboard = () => {
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointments: 0 });
  const [monthlyData, setMonthlyData] = useState<{ month: string; count: number }[]>([]);
  const [diagnosisData, setDiagnosisData] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      const [{ count: pCount }, { count: aCount }] = await Promise.all([
        supabase.from("patients").select("*", { count: "exact", head: true }),
        supabase.from("appointments").select("*", { count: "exact", head: true }),
      ]);

      const { data: doctors } = await supabase.from("user_roles").select("*").eq("role", "doctor");

      setStats({
        patients: pCount ?? 0,
        doctors: doctors?.length ?? 0,
        appointments: aCount ?? 0,
      });

      // Monthly appointments
      const { data: appts } = await supabase.from("appointments").select("appointment_date").order("appointment_date");
      if (appts) {
        const grouped: Record<string, number> = {};
        appts.forEach((a) => {
          const m = a.appointment_date.substring(0, 7);
          grouped[m] = (grouped[m] || 0) + 1;
        });
        setMonthlyData(Object.entries(grouped).slice(-6).map(([month, count]) => ({ month, count })));
      }

      // Diagnosis stats
      const { data: diagLogs } = await supabase.from("diagnosis_logs").select("risk_level");
      if (diagLogs && diagLogs.length > 0) {
        const riskCounts: Record<string, number> = {};
        diagLogs.forEach((d) => {
          const level = d.risk_level || "unknown";
          riskCounts[level] = (riskCounts[level] || 0) + 1;
        });
        setDiagnosisData(Object.entries(riskCounts).map(([name, value]) => ({ name, value })));
      }
    };
    fetchStats();
  }, []);

  const kpis = [
    { label: "Total Patients", value: stats.patients, icon: Users, color: "text-primary" },
    { label: "Total Doctors", value: stats.doctors, icon: Stethoscope, color: "text-accent" },
    { label: "Appointments", value: stats.appointments, icon: CalendarDays, color: "text-warning" },
    { label: "Revenue (est.)", value: `$${(stats.appointments * 75).toLocaleString()}`, icon: DollarSign, color: "text-success" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
              <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Monthly Appointments</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground text-sm">No appointment data yet</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Diagnosis Risk Levels</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            {diagnosisData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={diagnosisData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {diagnosisData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground text-sm">No diagnosis data yet</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
