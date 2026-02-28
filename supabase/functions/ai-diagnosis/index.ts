import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { symptoms, age, gender, medical_history, patient_id } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are a medical AI assistant helping doctors analyze patient symptoms. 
You must respond with ONLY valid JSON (no markdown, no code blocks) in this exact format:
{
  "possible_conditions": ["condition1", "condition2", "condition3"],
  "risk_level": "low|medium|high",
  "suggested_tests": ["test1", "test2"],
  "notes": "Additional clinical notes and recommendations"
}

Analyze the symptoms carefully considering the patient's age, gender, and medical history.
Be thorough but concise. List 2-5 possible conditions ordered by likelihood.
Suggest relevant diagnostic tests. Assess risk level based on symptom severity.`;

    const userPrompt = `Patient Details:
- Age: ${age}
- Gender: ${gender}
- Medical History: ${medical_history || "None provided"}

Symptoms: ${symptoms}

Please analyze these symptoms and provide your assessment.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No response from AI");
    }

    // Parse the JSON response, handling potential markdown code blocks
    let parsed;
    try {
      const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleanContent);
    } catch {
      // Fallback if AI doesn't return proper JSON
      parsed = {
        possible_conditions: ["Unable to parse AI response"],
        risk_level: "low",
        suggested_tests: ["General physical examination"],
        notes: content,
      };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("ai-diagnosis error:", error);
    return new Response(
      JSON.stringify({
        error: "AI analysis temporarily unavailable. Please try again later.",
        possible_conditions: [],
        risk_level: "low",
        suggested_tests: [],
        notes: "AI service is temporarily unavailable. Please proceed with manual diagnosis.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
