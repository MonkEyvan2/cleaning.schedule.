import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";

export function AdminCodeManagement() {
  const [showForm, setShowForm] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const adminCodes = useQuery(api.workers.getAdminCodes);
  const createAdminCode = useMutation(api.workers.createAdminCode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newCode.trim()) {
      toast.error("Please enter a security code");
      return;
    }

    if (newCode.trim().length < 6) {
      toast.error("Security code must be at least 6 characters long");
      return;
    }

    setIsLoading(true);
    try {
      await createAdminCode({
        code: newCode.trim(),
      });
      toast.success("Admin code created successfully!");
      setNewCode("");
      setShowForm(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to create admin code");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCode(result);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Admin Security Codes</h3>
          <p className="text-sm text-gray-600 mt-1">
            Manage security codes that allow users to register as administrators
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          {showForm ? "Cancel" : "Create New Code"}
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
          <h4 className="text-md font-semibold text-gray-900 mb-4">
            Create New Admin Security Code
          </h4>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
                Security Code *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  id="code"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter security code (min 6 characters)"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={generateRandomCode}
                  className="px-3 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Generate
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                This code will allow someone to register as an administrator. Keep it secure!
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? "Creating..." : "Create Code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setNewCode("");
                }}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Codes List */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h4 className="text-md font-semibold text-gray-900">All Admin Codes</h4>
        </div>
        
        {adminCodes && adminCodes.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No admin codes found. Create your first admin code to allow new administrators to register.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {adminCodes?.map((code) => (
              <div key={code._id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h5 className="font-mono font-semibold text-gray-900 text-lg">
                        {code.code}
                      </h5>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        code.isActive 
                          ? "bg-green-100 text-green-800" 
                          : "bg-red-100 text-red-800"
                      }`}>
                        {code.isActive ? "Active" : "Used"}
                      </span>
                    </div>
                    
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Created:</span>{" "}
                        {new Date(code._creationTime).toLocaleDateString()} at{" "}
                        {new Date(code._creationTime).toLocaleTimeString()}
                      </p>
                      {code.createdByUser && (
                        <p>
                          <span className="font-medium">Created by:</span>{" "}
                          {code.createdByUser.email}
                        </p>
                      )}
                      {!code.isActive && code.usedAt && (
                        <>
                          <p>
                            <span className="font-medium">Used:</span>{" "}
                            {new Date(code.usedAt).toLocaleDateString()} at{" "}
                            {new Date(code.usedAt).toLocaleTimeString()}
                          </p>
                          {code.usedByUser && (
                            <p>
                              <span className="font-medium">Used by:</span>{" "}
                              {code.usedByUser.email}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="ml-4">
                    {code.isActive && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(code.code);
                          toast.success("Code copied to clipboard!");
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Copy Code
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
