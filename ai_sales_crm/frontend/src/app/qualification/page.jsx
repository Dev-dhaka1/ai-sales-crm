"use client";

import { useState, useEffect } from "react";
import { leadsAPI, aiAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import toast from "react-hot-toast";
import { Search, Zap, Brain, CheckCircle2, XCircle } from "lucide-react";

export default function QualificationPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [search, setSearch] = useState("");

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const data = await leadsAPI.list({ per_page: 100, search });
      setLeads(data.leads);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  const handleResearch = async (leadId) => {
    setProcessingId(leadId);
    try {
      const updated = await aiAPI.research(leadId);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      toast.success("Research complete!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleQualify = async (leadId) => {
    setProcessingId(leadId);
    try {
      const updated = await aiAPI.qualify(leadId);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      toast.success("Qualification complete!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const scoreColor = (score) => {
    if (score >= 70) return "text-green-400";
    if (score >= 40) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Qualification" />
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
                  placeholder="Filter leads..."
                  className="input pl-9"
                />
              </div>
            </div>

            <div className="card p-0 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Lead</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Research Summary</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Score</th>
                    <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                    <th className="px-4 py-3 text-right text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {loading ? (
                    <tr><td colSpan={5} className="py-16 text-center"><LoadingSpinner /></td></tr>
                  ) : leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{lead.first_name} {lead.last_name || ""}</p>
                        <p className="text-gray-500 text-xs">{lead.company} · {lead.job_title}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-gray-400 text-xs line-clamp-2">
                          {lead.research_summary || <span className="text-gray-600 italic">Not researched yet</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {lead.qualification_score != null ? (
                          <span className={`text-lg font-bold ${scoreColor(lead.qualification_score)}`}>
                            {Math.round(lead.qualification_score)}
                          </span>
                        ) : <span className="text-gray-600">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        {lead.status === "qualified" ? (
                          <span className="flex items-center gap-1 text-green-400 text-xs"><CheckCircle2 className="h-3.5 w-3.5" /> Qualified</span>
                        ) : lead.status === "unqualified" ? (
                          <span className="flex items-center gap-1 text-red-400 text-xs"><XCircle className="h-3.5 w-3.5" /> Unqualified</span>
                        ) : (
                          <span className="text-gray-500 text-xs capitalize">{lead.status.replace(/_/g, " ")}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleResearch(lead.id)}
                            disabled={processingId === lead.id}
                            className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
                          >
                            {processingId === lead.id ? <LoadingSpinner size="sm" /> : <Brain className="h-3.5 w-3.5" />}
                            Research
                          </button>
                          <button
                            onClick={() => handleQualify(lead.id)}
                            disabled={processingId === lead.id}
                            className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                          >
                            {processingId === lead.id ? <LoadingSpinner size="sm" /> : <Zap className="h-3.5 w-3.5" />}
                            Qualify
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}