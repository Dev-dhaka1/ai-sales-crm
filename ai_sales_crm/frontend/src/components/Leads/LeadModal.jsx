"use client";

import { useState, useEffect } from "react";
import { leadsAPI } from "@/services/api";
import toast from "react-hot-toast";
import { X } from "lucide-react";

const INITIAL_FORM = {
  first_name: "", last_name: "", email: "", phone: "",
  company: "", job_title: "", industry: "", website: "",
  linkedin_url: "", location: "", notes: "",
};

export default function LeadModal({ lead, onClose, onSaved }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (lead) {
      setForm({
        first_name: lead.first_name || "",
        last_name: lead.last_name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        company: lead.company || "",
        job_title: lead.job_title || "",
        industry: lead.industry || "",
        website: lead.website || "",
        linkedin_url: lead.linkedin_url || "",
        location: lead.location || "",
        notes: lead.notes || "",
      });
    }
  }, [lead]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (lead) {
        await leadsAPI.update(lead.id, form);
        toast.success("Lead updated!");
      } else {
        await leadsAPI.create(form);
        toast.success("Lead created!");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, type = "text", half = false) => (
    <div className={half ? "col-span-1" : "col-span-2"}>
      <label className="label">{label}</label>
      <input
        type={type}
        value={form[name]}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
        className="input"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-white">
            {lead ? "Edit Lead" : "Add New Lead"}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-2 gap-4">
            {field("first_name", "First Name *", "text", true)}
            {field("last_name", "Last Name", "text", true)}
            {field("email", "Email", "email", true)}
            {field("phone", "Phone", "tel", true)}
            {field("company", "Company", "text", true)}
            {field("job_title", "Job Title", "text", true)}
            {field("industry", "Industry", "text", true)}
            {field("location", "Location", "text", true)}
            {field("website", "Website")}
            {field("linkedin_url", "LinkedIn URL")}
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="input resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading || !form.first_name} className="btn-primary">
              {loading ? "Saving..." : lead ? "Update Lead" : "Create Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}