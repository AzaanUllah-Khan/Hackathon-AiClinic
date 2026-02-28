import { useAuth } from "@/contexts/AuthContext";
import AdminDashboard from "@/components/dashboards/AdminDashboard";

const Analytics = () => {
  const { role } = useAuth();

  if (role === "admin" || role === "doctor") {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <AdminDashboard />
      </div>
    );
  }

  return <div className="text-center py-10 text-muted-foreground">Analytics not available for your role.</div>;
};

export default Analytics;
