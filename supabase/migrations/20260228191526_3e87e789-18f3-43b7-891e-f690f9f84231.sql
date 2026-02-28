
-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'doctor', 'receptionist', 'patient');

-- Create enum for appointment status
CREATE TYPE public.appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');

-- Create enum for subscription plan
CREATE TYPE public.subscription_plan AS ENUM ('free', 'pro');

-- Create enum for risk level
CREATE TYPE public.risk_level AS ENUM ('low', 'medium', 'high');

-- ============ PROFILES TABLE ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  subscription_plan subscription_plan NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER_ROLES TABLE ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ SECURITY DEFINER FUNCTIONS ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- ============ PATIENTS TABLE ============
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  address TEXT DEFAULT '',
  medical_history TEXT DEFAULT '',
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- ============ APPOINTMENTS TABLE ============
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES auth.users(id) NOT NULL,
  appointment_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  status appointment_status NOT NULL DEFAULT 'pending',
  notes TEXT DEFAULT '',
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- ============ PRESCRIPTIONS TABLE ============
CREATE TABLE public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES auth.users(id) NOT NULL,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  medicines JSONB NOT NULL DEFAULT '[]'::jsonb,
  instructions TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  pdf_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

-- ============ DIAGNOSIS_LOGS TABLE ============
CREATE TABLE public.diagnosis_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  doctor_id UUID REFERENCES auth.users(id) NOT NULL,
  symptoms TEXT NOT NULL,
  patient_age INTEGER,
  patient_gender TEXT,
  medical_history TEXT DEFAULT '',
  ai_response JSONB DEFAULT '{}'::jsonb,
  risk_level risk_level DEFAULT 'low',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.diagnosis_logs ENABLE ROW LEVEL SECURITY;

-- ============ AUTO-UPDATE TIMESTAMPS ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_prescriptions_updated_at BEFORE UPDATE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ AUTO-CREATE PROFILE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, '')
  );
  -- Auto-assign role from metadata, default to 'patient'
  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    NEW.id,
    COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'patient')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ RLS POLICIES: PROFILES ============
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Doctors can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Receptionists can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- ============ RLS POLICIES: USER_ROLES ============
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- ============ RLS POLICIES: PATIENTS ============
CREATE POLICY "Admins can manage patients" ON public.patients FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Doctors can view all patients" ON public.patients FOR SELECT USING (public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Doctors can create patients" ON public.patients FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Doctors can update patients" ON public.patients FOR UPDATE USING (public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Receptionists can view all patients" ON public.patients FOR SELECT USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Receptionists can create patients" ON public.patients FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Receptionists can update patients" ON public.patients FOR UPDATE USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Patients can view own record" ON public.patients FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.email = patients.email
  )
);

-- ============ RLS POLICIES: APPOINTMENTS ============
CREATE POLICY "Admins can manage appointments" ON public.appointments FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Doctors can view own appointments" ON public.appointments FOR SELECT USING (doctor_id = auth.uid());
CREATE POLICY "Doctors can update own appointments" ON public.appointments FOR UPDATE USING (doctor_id = auth.uid());
CREATE POLICY "Receptionists can view all appointments" ON public.appointments FOR SELECT USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Receptionists can create appointments" ON public.appointments FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Receptionists can update appointments" ON public.appointments FOR UPDATE USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Doctors can create appointments" ON public.appointments FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Patients can view own appointments" ON public.appointments FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patients pt
    JOIN public.profiles p ON p.email = pt.email
    WHERE pt.id = appointments.patient_id AND p.user_id = auth.uid()
  )
);

-- ============ RLS POLICIES: PRESCRIPTIONS ============
CREATE POLICY "Admins can manage prescriptions" ON public.prescriptions FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Doctors can view own prescriptions" ON public.prescriptions FOR SELECT USING (doctor_id = auth.uid());
CREATE POLICY "Doctors can create prescriptions" ON public.prescriptions FOR INSERT WITH CHECK (doctor_id = auth.uid());
CREATE POLICY "Doctors can update own prescriptions" ON public.prescriptions FOR UPDATE USING (doctor_id = auth.uid());
CREATE POLICY "Receptionists can view prescriptions" ON public.prescriptions FOR SELECT USING (public.has_role(auth.uid(), 'receptionist'));
CREATE POLICY "Patients can view own prescriptions" ON public.prescriptions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patients pt
    JOIN public.profiles p ON p.email = pt.email
    WHERE pt.id = prescriptions.patient_id AND p.user_id = auth.uid()
  )
);

-- ============ RLS POLICIES: DIAGNOSIS_LOGS ============
CREATE POLICY "Admins can manage diagnosis_logs" ON public.diagnosis_logs FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Doctors can view own diagnosis_logs" ON public.diagnosis_logs FOR SELECT USING (doctor_id = auth.uid());
CREATE POLICY "Doctors can create diagnosis_logs" ON public.diagnosis_logs FOR INSERT WITH CHECK (doctor_id = auth.uid());
CREATE POLICY "Patients can view own diagnosis_logs" ON public.diagnosis_logs FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patients pt
    JOIN public.profiles p ON p.email = pt.email
    WHERE pt.id = diagnosis_logs.patient_id AND p.user_id = auth.uid()
  )
);

-- ============ STORAGE BUCKET FOR PRESCRIPTIONS ============
INSERT INTO storage.buckets (id, name, public) VALUES ('prescriptions', 'prescriptions', true);

CREATE POLICY "Authenticated users can upload prescriptions" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'prescriptions' AND auth.role() = 'authenticated');
CREATE POLICY "Anyone can view prescriptions" ON storage.objects FOR SELECT USING (bucket_id = 'prescriptions');

-- ============ HELPER FUNCTION: CHECK DOCTOR AVAILABILITY ============
CREATE OR REPLACE FUNCTION public.check_doctor_availability(
  _doctor_id UUID,
  _date DATE,
  _time_slot TEXT,
  _exclude_appointment_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.appointments
    WHERE doctor_id = _doctor_id
      AND appointment_date = _date
      AND time_slot = _time_slot
      AND status != 'cancelled'
      AND (_exclude_appointment_id IS NULL OR id != _exclude_appointment_id)
  )
$$;
