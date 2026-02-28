import { Outlet } from "react-router-dom";
import AppSidebar from "./AppSidebar";

const AppLayout = () => {
  return (
    <div className="flex h-screen overflow-hidden">
      <AppSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container max-w-7xl py-6 px-4 md:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
