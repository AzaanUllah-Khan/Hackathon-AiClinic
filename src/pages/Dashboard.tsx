import { useAuth } from "@/contexts/AuthContext";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import DoctorDashboard from "@/components/dashboards/DoctorDashboard";
import ReceptionistDashboard from "@/components/dashboards/ReceptionistDashboard";
import PatientDashboard from "@/components/dashboards/PatientDashboard";

const Dashboard = () => {
  const { role } = useAuth();

  switch (role) {
    case "admin":
      return <AdminDashboard />;
    case "doctor":
      return <DoctorDashboard />;
    case "receptionist":
      return <ReceptionistDashboard />;
    case "patient":
      return <PatientDashboard />;
    default:
      return <div className="text-center py-10 text-muted-foreground">Loading dashboard...</div>;
  }
};

export default Dashboard;
