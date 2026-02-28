

# 🏥 AI-Powered Clinic Management SaaS

A production-ready clinic management platform with role-based access, AI-powered diagnostics, appointment scheduling, prescription management, and analytics — built on React + Supabase.

---

## 🔐 Authentication & Role-Based Access

- **Email/password registration and login** using Supabase Auth
- **4 user roles**: Admin, Doctor, Receptionist, Patient — stored in a secure `user_roles` table
- **Role-based dashboard routing**: Each role sees a tailored dashboard after login
- **Protected routes**: Unauthorized users are redirected; features are gated by role
- **Profile management**: Users can update their name, contact info, and avatar

---

## 👥 Patient Management

- **Add/Edit patients** with name, age, gender, contact info
- **Patient profile page** showing full details and a timeline of all interactions
- **Medical history timeline**: All appointments, diagnoses, and prescriptions displayed chronologically (latest first)
- **Search and filter** patients by name, age, or gender
- **Access control**: Doctors and receptionists can manage patients; patients see only their own records

---

## 📅 Appointment Management

- **Book appointments** by selecting a doctor, patient, date, and time slot
- **Double-booking prevention**: System checks doctor availability before confirming
- **Status workflow**: Pending → Confirmed → Completed
- **Doctor's daily schedule view**: Doctors see their appointments for any given day
- **Receptionist booking**: Receptionists can book on behalf of patients
- **Patient view**: Patients see their upcoming and past appointments

---

## 💊 Prescription System

- **Create prescriptions** with an array of medicines (name, dosage, frequency, duration)
- **Add instructions and notes** per prescription
- **Generate professional PDF** of the prescription using Edge Functions
- **Store PDFs** in Supabase Storage for persistent access
- **Patient download**: Patients can view and download their prescription PDFs
- **Linked to appointments**: Each prescription is tied to a specific patient and doctor

---

## 🤖 AI Features — Smart Symptom Checker

- **Doctor inputs**: symptoms, patient age, gender, and medical history
- **AI analyzes** and returns: possible conditions, risk level (low/medium/high), and suggested diagnostic tests
- **Powered by Google Gemini** via Lovable AI Gateway (Edge Function)
- **Results stored** in a `diagnosis_logs` table for future reference
- **Graceful fallback**: If AI is unavailable, the system continues normally with a friendly message
- **Viewable in patient timeline**: AI diagnosis results appear alongside other medical records

---

## 📊 Analytics Dashboard

### Admin Dashboard
- Total patients, doctors, and appointments (KPI cards)
- Monthly appointment trends (line/bar chart)
- Most common diagnoses (pie chart)
- Simulated revenue overview

### Doctor Dashboard
- Today's appointments count and list
- Monthly stats (appointments completed, prescriptions written)
- Prescription count over time

All analytics powered by Supabase queries with Recharts visualizations.

---

## 💳 SaaS Subscription Layer

- **Free plan**: Limited to 20 patients, AI features disabled, basic analytics
- **Pro plan**: Unlimited patients, AI symptom checker enabled, full analytics
- **Feature gating**: UI elements and API calls check the user's subscription plan before allowing access
- **Plan stored on user profile**: Easily upgradable (payment integration can be added later with Stripe)

---

## 🗄️ Database Structure (Supabase/PostgreSQL)

- **profiles** — name, email, avatar, subscription plan, linked to auth.users
- **user_roles** — secure role assignment (admin, doctor, receptionist, patient)
- **patients** — demographics, contact info, created_by reference
- **appointments** — patient, doctor, date/time, status, timestamps
- **prescriptions** — patient, doctor, medicines array (JSONB), instructions, notes, PDF URL
- **diagnosis_logs** — patient, symptoms, AI response, risk level, timestamps

All tables secured with Row-Level Security policies matching each role's permissions.

---

## 🎨 UI & Experience

- **Clean, professional medical UI** with Tailwind CSS
- **Responsive design** for desktop and tablet use
- **Sidebar navigation** with role-appropriate menu items
- **Loading states and skeleton screens** throughout
- **Toast notifications** for all actions (success, error, warnings)
- **Search, filter, and pagination** on all list views

