import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";

interface AppointmentFormProps {
  workerId: Id<"workers">;
}

export function AppointmentForm({ workerId }: AppointmentFormProps) {
  const [clientId, setClientId] = useState<Id<"clients"> | "">("");
  const [selectedWorkerId, setSelectedWorkerId] = useState<Id<"workers"> | "">(workerId);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const clients = useQuery(api.clients.getAllClients);
  const workers = useQuery(api.workers.getAllWorkers);
  const createAppointment = useMutation(api.appointments.createAppointment);
  const deleteAppointment = useMutation(api.appointments.deleteAppointment);
  const allAppointments = useQuery(api.appointments.getAllAppointments, {
    date: selectedDate,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!clientId || !selectedWorkerId || !date || !startTime || !endTime) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (startTime >= endTime) {
      toast.error("End time must be after start time");
      return;
    }

    setIsLoading(true);
    try {
      await createAppointment({
        clientId: clientId as Id<"clients">,
        workerId: selectedWorkerId as Id<"workers">,
        date,
        startTime,
        endTime,
        notes: notes.trim() || undefined,
      });
      
      toast.success("Appointment created successfully!");
      
      // Reset form
      setClientId("");
      setSelectedWorkerId(workerId);
      setDate("");
      setStartTime("");
      setEndTime("");
      setNotes("");
    } catch (error) {
      toast.error("Failed to create appointment");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAppointment = async (appointmentId: Id<"appointments">, clientName: string) => {
    if (!confirm(`Are you sure you want to delete the appointment with ${clientName}? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteAppointment({ appointmentId });
      toast.success("Appointment deleted successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete appointment");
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
    <div className="space-y-8">
      {/* Create New Appointment Form */}
      <div className="max-w-2xl">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">
          Create New Appointment
        </h3>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="client" className="block text-sm font-medium text-gray-700 mb-2">
                Client *
              </label>
              <select
                id="client"
                value={clientId}
                onChange={(e) => setClientId(e.target.value as Id<"clients"> | "")}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a client</option>
                {clients?.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="worker" className="block text-sm font-medium text-gray-700 mb-2">
                Worker *
              </label>
              <select
                id="worker"
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value as Id<"workers"> | "")}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a worker</option>
                {workers?.map((worker) => (
                  <option key={worker._id} value={worker._id}>
                    {worker.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                Date *
              </label>
              <input
                type="date"
                id="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="startTime" className="block text-sm font-medium text-gray-700 mb-2">
                  Start Time *
                </label>
                <input
                  type="time"
                  id="startTime"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label htmlFor="endTime" className="block text-sm font-medium text-gray-700 mb-2">
                  End Time *
                </label>
                <input
                  type="time"
                  id="endTime"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Any special instructions or notes..."
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full md:w-auto bg-blue-600 text-white py-2 px-6 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Creating..." : "Create Appointment"}
          </button>
        </form>
      </div>

      {/* Existing Appointments */}
      <div className="border-t border-gray-200 pt-8">
        <div className="flex items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-900">
            Manage Existing Appointments
          </h3>
          <div className="flex items-center gap-2">
            <label htmlFor="appointmentDate" className="text-sm font-medium text-gray-700">
              Date:
            </label>
            <input
              type="date"
              id="appointmentDate"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {allAppointments && allAppointments.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
            <p>No appointments found for {new Date(selectedDate).toLocaleDateString()}.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {allAppointments?.map((appointment) => (
              <div
                key={appointment._id}
                className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h4 className="font-semibold text-gray-900 text-lg">
                        {appointment.client?.name || "Unknown Client"}
                      </h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                        {appointment.status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div className="space-y-2">
                        <p>
                          <span className="font-medium">Time:</span>{" "}
                          {formatTime(appointment.startTime)} - {formatTime(appointment.endTime)}
                        </p>
                        <p>
                          <span className="font-medium">Worker:</span>{" "}
                          {appointment.worker?.name || "Unknown Worker"}
                        </p>
                        <p>
                          <span className="font-medium">Address:</span>{" "}
                          {appointment.client?.address || "No address"}
                        </p>
                      </div>
                      <div className="space-y-2">
                        {appointment.client?.phone && (
                          <p>
                            <span className="font-medium">Phone:</span>{" "}
                            {appointment.client.phone}
                          </p>
                        )}
                        {appointment.client?.email && (
                          <p>
                            <span className="font-medium">Email:</span>{" "}
                            {appointment.client.email}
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
                  </div>
                  
                  <div className="ml-6">
                    <button
                      onClick={() => handleDeleteAppointment(appointment._id, appointment.client?.name || "Unknown Client")}
                      className="px-4 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
                    >
                      Delete
                    </button>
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
