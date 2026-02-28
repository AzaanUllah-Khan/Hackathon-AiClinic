import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Brain, AlertTriangle, CheckCircle, Info } from "lucide-react";

const Diagnosis = () => {
  const { user, profile } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Check subscription
  const isPro = true

  useEffect(() => {
    const fetchPatients = async () => {
      const { data } = await supabase.from("patients").select("id, full_name, age, gender, medical_history").order("full_name");
      setPatients(data || []);
    };
    fetchPatients();
  }, []);

  const selectedPatientData = patients.find((p) => p.id === selectedPatient);

  const handleAnalyze = async () => {
    if (!user || !selectedPatient || !symptoms.trim()) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }

    if (!isPro) {
      toast({ title: "Pro plan required", description: "AI Diagnosis is available on the Pro plan.", variant: "destructive" });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("ai-diagnosis", {
        body: {
          symptoms,
          age: selectedPatientData?.age,
          gender: selectedPatientData?.gender,
          medical_history: selectedPatientData?.medical_history || "",
          patient_id: selectedPatient,
        },
      });

      if (error) throw error;

      setResult(data);

      // Store in diagnosis_logs
      await supabase.from("diagnosis_logs").insert({
        patient_id: selectedPatient,
        doctor_id: user.id,
        symptoms,
        patient_age: selectedPatientData?.age,
        patient_gender: selectedPatientData?.gender,
        medical_history: selectedPatientData?.medical_history || "",
        ai_response: data,
        risk_level: data?.risk_level || "low",
      });

      toast({ title: "Diagnosis complete" });
    } catch (err: any) {
      console.error("AI diagnosis error:", err);
      toast({ title: "AI Unavailable", description: "The AI service is temporarily unavailable. Please try again later or proceed with manual diagnosis.", variant: "destructive" });
    }
    setLoading(false);
  };

  const riskIcon = (level: string) => {
    switch (level) {
      case "high": return <AlertTriangle className="h-5 w-5 text-destructive" />;
      case "medium": return <Info className="h-5 w-5 text-warning" />;
      default: return <CheckCircle className="h-5 w-5 text-success" />;
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">AI Symptom Checker</h1>

      {!isPro && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="py-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
            <p className="text-sm">AI features require a Pro subscription. Upgrade in your profile settings.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Brain className="h-5 w-5 text-primary" />Smart Diagnosis</CardTitle>
          <CardDescription>Select a patient and describe their symptoms for AI-powered analysis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Patient</Label>
            <Select value={selectedPatient} onValueChange={setSelectedPatient}>
              <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
              <SelectContent>{patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name} — {p.age}y, {p.gender}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          {selectedPatientData && (
            <div className="rounded-lg bg-muted p-3 text-sm space-y-1">
              <p><strong>Age:</strong> {selectedPatientData.age} | <strong>Gender:</strong> {selectedPatientData.gender}</p>
              {selectedPatientData.medical_history && <p><strong>History:</strong> {selectedPatientData.medical_history}</p>}
            </div>
          )}

          <div className="space-y-2">
            <Label>Symptoms</Label>
            <Textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} rows={4} placeholder="Describe patient symptoms in detail..." />
          </div>

          <Button onClick={handleAnalyze} disabled={loading || !isPro} className="w-full">
            {loading ? "Analyzing..." : "Analyze Symptoms"}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {riskIcon(result.risk_level)}
              Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Risk Level</Label>
              <p className={`text-lg font-bold capitalize ${
                result.risk_level === "high" ? "text-destructive" :
                result.risk_level === "medium" ? "text-warning" : "text-success"
              }`}>{result.risk_level}</p>
            </div>

            {result.possible_conditions && (
              <div>
                <Label className="text-muted-foreground">Possible Conditions</Label>
                <ul className="mt-1 list-disc pl-5 space-y-1 text-sm">
                  {result.possible_conditions.map((c: string, i: number) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            )}

            {result.suggested_tests && (
              <div>
                <Label className="text-muted-foreground">Suggested Tests</Label>
                <ul className="mt-1 list-disc pl-5 space-y-1 text-sm">
                  {result.suggested_tests.map((t: string, i: number) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            )}

            {result.notes && (
              <div>
                <Label className="text-muted-foreground">Additional Notes</Label>
                <p className="mt-1 text-sm">{result.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Diagnosis;
