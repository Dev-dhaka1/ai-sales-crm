"use client";

import { useEffect, useState } from "react";
import { analyticsAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import StatsCard from "@/components/Dashboard/StatsCard";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import { Users, Mail, Calendar, TrendingUp, Target, Zap } from "lucide-react";

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getSummary().then(setStats).finally(() => setLoading(false));
  }, []);

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Analytics" />
          <div className="p-6 space-y-6">
            {loading ? (
              <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  <StatsCard label="Total Leads" value={stats?.total_leads || 0} icon={Users} color="indigo" />
                  <StatsCard label="Qualified" value={stats?.qualified_leads || 0} icon={Target} color="green" />
                  <StatsCard label="Emails Sent" value={stats?.emails_sent || 0} icon={Mail} color="blue" />
                  <StatsCard label="Meetings Booked" value={stats?.meetings_booked || 0} icon={Calendar} color="purple" />
                  <StatsCard label="Qualification Rate" value={`${stats?.qualification_rate || 0}%`} icon={TrendingUp} color="yellow" />
                  <StatsCard label="Response Rate" value={`${stats?.response_rate || 0}%`} icon={Zap} color="indigo" />
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold text-white mb-6">Lead Funnel</h3>
                  <div className="space-y-4">
                    {Object.entries(stats?.leads_by_status || {}).map(([status, count]) => {
                      const pct = stats?.total_leads ? Math.round((count / stats.total_leads) * 100) : 0;
                      return (
                        <div key={status} className="space-y-1.5">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-400 capitalize">{status.replace(/_/g, " ")}</span>
                            <span className="text-white font-medium">{count} <span className="text-gray-500">({pct}%)</span></span>
                          </div>
                          <div className="bg-gray-800 rounded-full h-2.5">
                            <div className="h-2.5 rounded-full bg-indigo-600 transition-all duration-500" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}