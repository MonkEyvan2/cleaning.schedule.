import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { ScheduleView } from "./ScheduleView";
import { AppointmentForm } from "./AppointmentForm";
import { ClientManagement } from "./ClientManagement";
import { WorkerManagement } from "./WorkerManagement";
import { AdminCodeManagement } from "./AdminCodeManagement";

interface DashboardProps {
  worker: {
    _id: Id<"workers">;
    name: string;
    email?: string;
    phone?: string;
    role?: "admin" | "worker";
  };
}

type TabType = "schedule" | "appointments" | "clients" | "workers" | "admin-codes";

export function Dashboard({ worker }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>("schedule");
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const appointments = useQuery(api.appointments.getMyAppointments, {
    date: selectedDate,
  });

  // Define tabs based on user role
  const tabs = [
    { id: "schedule" as const, label: "My Schedule", icon: "📅" },
    ...(worker.role === "admin" ? [
      { id: "appointments" as const, label: "Manage Appointments", icon: "➕" },
      { id: "clients" as const, label: "Clients", icon: "👥" },
      { id: "workers" as const, label: "Workers", icon: "👷" },
      { id: "admin-codes" as const, label: "Admin Codes", icon: "🔐" },
    ] : []),
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Welcome back, {worker.name}!
            </h1>
            <p className="text-gray-600 mb-1">
              {worker.role === "admin" 
                ? "Manage your cleaning schedule and appointments" 
                : "View your cleaning schedule"}
            </p>
            <p className="text-sm text-gray-500">
              {worker.email ? `Signed in as: ${worker.email}` : "Email not available"}
            </p>
          </div>
          <div className="text-right">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              worker.role === "admin" 
                ? "bg-purple-100 text-purple-800" 
                : "bg-blue-100 text-blue-800"
            }`}>
              {worker.role === "admin" ? "👑 Admin" : "👷 Worker"}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "schedule" && (
            <ScheduleView
              appointments={appointments || []}
              selectedDate={selectedDate}
              onDateChange={setSelectedDate}
              userRole={worker.role || "worker"}
            />
          )}
          
          {activeTab === "appointments" && worker.role === "admin" && (
            <AppointmentForm workerId={worker._id} />
          )}
          
          {activeTab === "clients" && worker.role === "admin" && (
            <ClientManagement />
          )}
          
          {activeTab === "workers" && worker.role === "admin" && (
            <WorkerManagement />
          )}
          
          {activeTab === "admin-codes" && worker.role === "admin" && (
            <AdminCodeManagement />
          )}
        </div>
      </div>
    </div>
  );
}
