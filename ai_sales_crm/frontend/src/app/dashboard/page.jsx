"use client";

import { useEffect, useState } from "react";
import { analyticsAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import StatsCard from "@/components/Dashboard/StatsCard";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import { Users, Mail, Calendar, TrendingUp, Zap, Target } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getSummary()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const STATUS_COLORS = {
    new: "bg-gray-700",
    researching: "bg-blue-600",
    qualified: "bg-green-600",
    unqualified: "bg-red-600",
    outreach_sent: "bg-yellow-600",
    replied: "bg-purple-600",
    meeting_booked: "bg-indigo-600",
    closed_won: "bg-emerald-600",
    closed_lost: "bg-gray-600",
  };

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Dashboard" />
          <div className="p-6 space-y-6">

            {/* Welcome Banner */}
            <div className="card bg-gradient-to-r from-indigo-900/40 to-purple-900/40 border-indigo-800">
              <h2 className="text-2xl font-bold text-white">
                Welcome back, {user?.full_name?.split(" ")[0]} 👋
              </h2>
              <p className="text-gray-400 mt-1">
                Here's what's happening with your leads today.
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <LoadingSpinner size="lg" />
              </div>
            ) : stats ? (
              <>
                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  <StatsCard label="Total Leads" value={stats.total_leads} icon={Users} color="indigo" />
                  <StatsCard label="Qualified Leads" value={stats.qualified_leads} icon={Target} color="green" />
                  <StatsCard label="Emails Sent" value={stats.emails_sent} icon={Mail} color="blue" />
                  <StatsCard label="Meetings Booked" value={stats.meetings_booked} icon={Calendar} color="purple" />
                  <StatsCard label="Qualification Rate" value={`${stats.qualification_rate}%`} icon={TrendingUp} color="yellow" />
                  <StatsCard label="New Leads This Week" value={stats.leads_added_this_week} icon={Zap} color="indigo" />
                </div>

                {/* Lead Pipeline */}
                <div className="card">
                  <h3 className="text-lg font-semibold text-white mb-4">Lead Pipeline</h3>
                  <div className="space-y-3">
                    {Object.entries(stats.leads_by_status).map(([status, count]) => (
                      <div key={status} className="flex items-center gap-4">
                        <span className="w-36 text-sm text-gray-400 capitalize">
                          {status.replace(/_/g, " ")}
                        </span>
                        <div className="flex-1 bg-gray-800 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${STATUS_COLORS[status] || "bg-indigo-600"} transition-all`}
                            style={{
                              width: stats.total_leads
                                ? `${(count / stats.total_leads) * 100}%`
                                : "0%",
                            }}
                          />
                        </div>
                        <span className="w-8 text-sm text-gray-300 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rates Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-2">Response Rate</h3>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-indigo-400">{stats.response_rate}%</span>
                      <span className="text-gray-500 pb-1">of emails sent</span>
                    </div>
                    <div className="mt-4 bg-gray-800 rounded-full h-3">
                      <div
                        className="h-3 rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(stats.response_rate, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-2">Qualification Rate</h3>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-green-400">{stats.qualification_rate}%</span>
                      <span className="text-gray-500 pb-1">of total leads</span>
                    </div>
                    <div className="mt-4 bg-gray-800 rounded-full h-3">
                      <div
                        className="h-3 rounded-full bg-green-600"
                        style={{ width: `${Math.min(stats.qualification_rate, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="card text-center py-12 text-gray-500">
                No analytics data yet. Add some leads to get started!
              </div>
            )}

          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}