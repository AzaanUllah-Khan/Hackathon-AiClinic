import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CalendarDays, Pill, Brain } from "lucide-react";
import { format } from "date-fns";

const PatientProfile = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      const { data: p } = await supabase.from("patients").select("*").eq("id", id).single();
      setPatient(p);

      // Fetch timeline items
      const [{ data: appts }, { data: rxs }, { data: diags }] = await Promise.all([
        supabase.from("appointments").select("*, profiles!appointments_doctor_id_fkey(full_name)").eq("patient_id", id).order("appointment_date", { ascending: false }),
        supabase.from("prescriptions").select("*, profiles!prescriptions_doctor_id_fkey(full_name)").eq("patient_id", id).order("created_at", { ascending: false }),
        supabase.from("diagnosis_logs").select("*").eq("patient_id", id).order("created_at", { ascending: false }),
      ]);

      const items: any[] = [];
      (appts || []).forEach((a) => items.push({ ...a, type: "appointment", date: a.appointment_date }));
      (rxs || []).forEach((r) => items.push({ ...r, type: "prescription", date: r.created_at }));
      (diags || []).forEach((d) => items.push({ ...d, type: "diagnosis", date: d.created_at }));

      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setTimeline(items);
    };
    fetchData();
  }, [id]);

  if (!patient) return <div className="text-center py-10 text-muted-foreground">Loading...</div>;

  const getIcon = (type: string) => {
    switch (type) {
      case "appointment": return <CalendarDays className="h-4 w-4 text-primary" />;
      case "prescription": return <Pill className="h-4 w-4 text-accent" />;
      case "diagnosis": return <Brain className="h-4 w-4 text-warning" />;
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate("/patients")} className="gap-2"><ArrowLeft className="h-4 w-4" />Back</Button>

      <Card>
        <CardHeader><CardTitle>{patient.full_name}</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-muted-foreground">Age:</span> <strong>{patient.age}</strong></div>
            <div><span className="text-muted-foreground">Gender:</span> <strong className="capitalize">{patient.gender}</strong></div>
            <div><span className="text-muted-foreground">Phone:</span> <strong>{patient.phone || "—"}</strong></div>
            <div><span className="text-muted-foreground">Email:</span> <strong>{patient.email || "—"}</strong></div>
          </div>
          {patient.medical_history && (
            <div className="mt-4 text-sm">
              <span className="text-muted-foreground">Medical History:</span>
              <p className="mt-1">{patient.medical_history}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <h2 className="text-xl font-semibold">Medical Timeline</h2>
      {timeline.length === 0 ? (
        <p className="text-sm text-muted-foreground">No records yet</p>
      ) : (
        <div className="space-y-3">
          {timeline.map((item, i) => (
            <Card key={i}>
              <CardContent className="flex items-start gap-4 py-4">
                <div className="mt-0.5">{getIcon(item.type)}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{item.type}</Badge>
                    <span className="text-xs text-muted-foreground">{format(new Date(item.date), "PPP")}</span>
                  </div>
                  {item.type === "appointment" && (
                    <p className="mt-1 text-sm">Appointment with Dr. {(item.profiles as any)?.full_name} — <span className="capitalize">{item.status}</span></p>
                  )}
                  {item.type === "prescription" && (
                    <p className="mt-1 text-sm">Prescription by Dr. {(item.profiles as any)?.full_name} — {(item.medicines as any[])?.length || 0} medicines</p>
                  )}
                  {item.type === "diagnosis" && (
                    <div className="mt-1 text-sm">
                      <p>Symptoms: {item.symptoms}</p>
                      <p>Risk: <span className="font-medium capitalize">{item.risk_level}</span></p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientProfile;
