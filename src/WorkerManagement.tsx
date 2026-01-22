import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { toast } from "sonner";

export function WorkerManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Id<"workers"> | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "worker" as "admin" | "worker",
  });
  const [isLoading, setIsLoading] = useState(false);

  const workers = useQuery(api.workers.getAllWorkers);
  const createWorker = useMutation(api.workers.createWorker);
  const updateWorker = useMutation(api.workers.updateWorker);
  const deleteWorker = useMutation(api.workers.deleteWorker);

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      role: "worker",
    });
    setEditingWorker(null);
    setShowForm(false);
  };

  const handleEdit = (worker: any) => {
    setFormData({
      name: worker.name,
      email: worker.email || "",
      phone: worker.phone || "",
      role: worker.role || "worker",
    });
    setEditingWorker(worker._id);
    setShowForm(true);
  };

  const handleDelete = async (workerId: Id<"workers">, workerName: string) => {
    if (!confirm(`Are you sure you want to delete ${workerName}? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteWorker({ workerId });
      toast.success("Worker deleted successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete worker");
      console.error(error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error("Name and email are required");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    try {
      if (editingWorker) {
        await updateWorker({
          workerId: editingWorker,
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim() || undefined,
          role: formData.role,
        });
        toast.success("Worker updated successfully!");
      } else {
        await createWorker({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim() || undefined,
          role: formData.role,
        });
        toast.success("Worker created successfully!");
      }
      resetForm();
    } catch (error: any) {
      toast.error(error.message || (editingWorker ? "Failed to update worker" : "Failed to create worker"));
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Worker Management</h3>
          <p className="text-sm text-gray-600 mt-1">
            Manage cleaning staff and administrators
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          {showForm ? "Cancel" : "Add New Worker"}
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
          <h4 className="text-md font-semibold text-gray-900 mb-4">
            {editingWorker ? "Edit Worker" : "Add New Worker"}
          </h4>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                  Role *
                </label>
                <select
                  id="role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as "admin" | "worker" })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="worker">Worker</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? "Saving..." : editingWorker ? "Update Worker" : "Add Worker"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Workers List */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h4 className="text-md font-semibold text-gray-900">All Workers</h4>
        </div>
        
        {workers && workers.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No workers found. Add your first worker to get started.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {workers?.map((worker) => (
              <div key={worker._id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h5 className="font-semibold text-gray-900">{worker.name}</h5>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        worker.role === "admin" 
                          ? "bg-purple-100 text-purple-800" 
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {worker.role === "admin" ? "👑 Admin" : "👷 Worker"}
                      </span>
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Email:</span> {worker.email}
                      </p>
                      {worker.phone && (
                        <p>
                          <span className="font-medium">Phone:</span> {worker.phone}
                        </p>
                      )}
                      <p className={`text-xs ${worker.isActive ? "text-green-600" : "text-red-600"}`}>
                        {worker.isActive ? "✅ Active" : "❌ Inactive"}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleEdit(worker)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(worker._id, worker.name)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium"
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
