"use client";

import { useEffect, useState, useRef } from "react";
import { leadsAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import LeadModal from "@/components/Leads/LeadModal";
import LeadRow from "@/components/Leads/LeadRow";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import toast from "react-hot-toast";
import { Plus, Upload, Search, Trash2 } from "lucide-react";

const STATUS_OPTIONS = [
  "all","new","researching","qualified","unqualified",
  "outreach_sent","replied","meeting_booked","closed_won","closed_lost",
];

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const fileInputRef = useRef(null);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const params = { page, per_page: 20 };
      if (search) params.search = search;
      if (statusFilter !== "all") params.status = statusFilter;
      const data = await leadsAPI.list(params);
      setLeads(data.leads);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, [page, statusFilter]);

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await leadsAPI.importCSV(file);
      toast.success(`Imported ${result.created} leads! (${result.skipped} skipped)`);
      fetchLeads();
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = "";
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!confirm(`Delete ${selectedIds.length} leads?`)) return;
    try {
      await leadsAPI.bulkDelete(selectedIds);
      toast.success(`Deleted ${selectedIds.length} leads`);
      setSelectedIds([]);
      fetchLeads();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleSelect = (id) =>
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const toggleSelectAll = () =>
    setSelectedIds(selectedIds.length === leads.length ? [] : leads.map((l) => l.id));

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Leads" />
          <div className="p-6 space-y-4">

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
                    placeholder="Search leads..."
                    className="input pl-9 w-64"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="input w-44 capitalize"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                {selectedIds.length > 0 && (
                  <button onClick={handleBulkDelete} className="btn-danger flex items-center gap-2">
                    <Trash2 className="h-4 w-4" /> Delete ({selectedIds.length})
                  </button>
                )}
                <input ref={fileInputRef} type="file" accept=".csv" onChange={handleCSVUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="btn-secondary flex items-center gap-2">
                  <Upload className="h-4 w-4" /> Import CSV
                </button>
                <button
                  onClick={() => { setEditingLead(null); setShowModal(true); }}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" /> Add Lead
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input type="checkbox"
                          checked={selectedIds.length === leads.length && leads.length > 0}
                          onChange={toggleSelectAll}
                          className="rounded border-gray-600"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Name</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Company</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Status</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Score</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Created</th>
                      <th className="px-4 py-3 text-right text-gray-400 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {loading ? (
                      <tr><td colSpan={7} className="py-16 text-center"><LoadingSpinner /></td></tr>
                    ) : leads.length === 0 ? (
                      <tr><td colSpan={7} className="py-16 text-center text-gray-500">No leads found.</td></tr>
                    ) : (
                      leads.map((lead) => (
                        <LeadRow
                          key={lead.id}
                          lead={lead}
                          selected={selectedIds.includes(lead.id)}
                          onSelect={() => toggleSelect(lead.id)}
                          onEdit={() => { setEditingLead(lead); setShowModal(true); }}
                          onRefresh={fetchLeads}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
                  <span className="text-sm text-gray-500">{total} leads · Page {page} of {pages}</span>
                  <div className="flex gap-2">
                    <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary py-1 px-3 text-sm disabled:opacity-40">Previous</button>
                    <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} className="btn-secondary py-1 px-3 text-sm disabled:opacity-40">Next</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      {showModal && (
        <LeadModal lead={editingLead} onClose={() => setShowModal(false)} onSaved={fetchLeads} />
      )}
    </ProtectedRoute>
  );
}