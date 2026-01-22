import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { Dashboard } from "./Dashboard";
import { WorkerSetup } from "./WorkerSetup";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-blue-600 text-white h-16 flex justify-between items-center shadow-lg px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-bold text-sm">🧽</span>
          </div>
          <h2 className="text-xl font-semibold">CleanSchedule Pro</h2>
        </div>
        <Authenticated>
          <SignOutButton />
        </Authenticated>
      </header>
      <main className="flex-1 p-4">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const currentWorker = useQuery(api.workers.getCurrentWorker);

  if (loggedInUser === undefined || currentWorker === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <Unauthenticated>
        <div className="max-w-md mx-auto mt-20">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome to CleanSchedule Pro
            </h1>
            <p className="text-gray-600 mb-2">
              Sign in with your email to access your cleaning schedule
            </p>
            <p className="text-sm text-blue-600">
              Email authentication required for secure access
            </p>
          </div>
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        {!loggedInUser?.email ? (
          <div className="max-w-md mx-auto mt-20">
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <h2 className="text-lg font-semibold text-red-800 mb-2">
                Email Required
              </h2>
              <p className="text-red-600">
                Please sign in with an email address to use this application.
              </p>
            </div>
          </div>
        ) : !currentWorker ? (
          <WorkerSetup />
        ) : (
          <Dashboard worker={currentWorker} />
        )}
      </Authenticated>
    </div>
  );
}
