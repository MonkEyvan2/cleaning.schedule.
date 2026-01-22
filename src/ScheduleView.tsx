import { useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";

interface Appointment {
  _id: Id<"appointments">;
  date: string;
  startTime: string;
  endTime: string;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string;
  client: {
    _id: Id<"clients">;
    name: string;
    address: string;
    phone?: string;
  } | null;
  worker: {
    _id: Id<"workers">;
    name: string;
  } | null;
}

interface ScheduleViewProps {
  appointments: Appointment[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  userRole: "admin" | "worker";
}

export function ScheduleView({ appointments, selectedDate, onDateChange, userRole }: ScheduleViewProps) {
  const updateAppointment = useMutation(api.appointments.updateAppointment);

  const handleStatusChange = async (appointmentId: Id<"appointments">, status: "scheduled" | "completed" | "cancelled") => {
    try {
      await updateAppointment({
        appointmentId,
        status,
      });
      toast.success(`Appointment marked as ${status}`);
    } catch (error) {
      toast.error("Failed to update appointment");
      console.error(error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="space-y-6">
      {/* Date Selector */}
      <div className="flex items-center gap-4">
        <label htmlFor="date" className="text-sm font-medium text-gray-700">
          Select Date:
        </label>
        <input
          type="date"
          id="date"
          value={selectedDate}
          onChange={(e) => onDateChange(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">
          {userRole === "admin" ? "All Appointments" : "My Schedule"} for {new Date(selectedDate).toLocaleDateString()}
        </h3>
        
        {appointments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No appointments scheduled for this date.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {appointments.map((appointment) => (
              <div
                key={appointment._id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-gray-900">
                        {appointment.client?.name || "Unknown Client"}
                      </h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                        {appointment.status}
                      </span>
                    </div>
                    
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Time:</span>{" "}
                        {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                      </p>
                      <p>
                        <span className="font-medium">Address:</span>{" "}
                        {appointment.client?.address || "No address"}
                      </p>
                      {appointment.client?.phone && (
                        <p>
                          <span className="font-medium">Phone:</span>{" "}
                          {appointment.client.phone}
                        </p>
                      )}
                      {userRole === "admin" && appointment.worker && (
                        <p>
                          <span className="font-medium">Worker:</span>{" "}
                          {appointment.worker.name}
                        </p>
                      )}
                      {appointment.notes && (
                        <p>
                          <span className="font-medium">Notes:</span>{" "}
                          {appointment.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    {appointment.status !== "completed" && (
                      <button
                        onClick={() => handleStatusChange(appointment._id, "completed")}
                        className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                      >
                        Complete
                      </button>
                    )}
                    {appointment.status === "scheduled" && (
                      <button
                        onClick={() => handleStatusChange(appointment._id, "cancelled")}
                        className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                    {appointment.status === "cancelled" && (
                      <button
                        onClick={() => handleStatusChange(appointment._id, "scheduled")}
                        className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                      >
                        Reschedule
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
