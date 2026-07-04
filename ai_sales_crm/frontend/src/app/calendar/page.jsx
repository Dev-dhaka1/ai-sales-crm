"use client";

import { useState, useEffect } from "react";
import { calendarAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import toast from "react-hot-toast";
import { Plus, Clock, MapPin, Video, Trash2 } from "lucide-react";

const STATUS_STYLES = {
  scheduled: "bg-indigo-900 text-indigo-300",
  completed: "bg-green-900 text-green-300",
  cancelled: "bg-gray-700 text-gray-400",
  no_show: "bg-red-900 text-red-300",
};

function AppointmentCard({ appt, onDelete, past }) {
  return (
    <div className={`card flex items-start justify-between ${past ? "opacity-60" : ""}`}>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-white">{appt.title}</h3>
          <span className={`badge ${STATUS_STYLES[appt.status]}`}>{appt.status}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {new Date(appt.start_time).toLocaleString()} – {new Date(appt.end_time).toLocaleTimeString()}
          </span>
          {appt.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{appt.location}</span>}
          {appt.meeting_url && (
            <a href={appt.meeting_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300">
              <Video className="h-3.5 w-3.5" /> Join
            </a>
          )}
        </div>
        {appt.description && <p className="text-gray-500 text-sm">{appt.description}</p>}
      </div>
      <button onClick={() => onDelete(appt.id)} className="text-gray-600 hover:text-red-400 transition-colors ml-4">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function CalendarPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", start_time: "", end_time: "", location: "", meeting_url: "" });

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      setAppointments(await calendarAPI.list());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await calendarAPI.create(form);
      toast.success("Appointment created!");
      setShowForm(false);
      setForm({ title: "", description: "", start_time: "", end_time: "", location: "", meeting_url: "" });
      fetchAppointments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this appointment?")) return;
    try {
      await calendarAPI.delete(id);
      toast.success("Deleted");
      fetchAppointments();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const upcoming = appointments.filter((a) => new Date(a.start_time) >= new Date());
  const past = appointments.filter((a) => new Date(a.start_time) < new Date());

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Calendar" />
          <div className="p-6 space-y-6">
            <div className="flex justify-end">
              <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
                <Plus className="h-4 w-4" /> New Appointment
              </button>
            </div>

            {showForm && (
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">New Appointment</h3>
                <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="label">Title *</label>
                    <input value={form.title} onChange={(e) => setForm(f => ({...f, title: e.target.value}))} required className="input" />
                  </div>
                  <div>
                    <label className="label">Start Time *</label>
                    <input type="datetime-local" value={form.start_time} onChange={(e) => setForm(f => ({...f, start_time: e.target.value}))} required className="input" />
                  </div>
                  <div>
                    <label className="label">End Time *</label>
                    <input type="datetime-local" value={form.end_time} onChange={(e) => setForm(f => ({...f, end_time: e.target.value}))} required className="input" />
                  </div>
                  <div>
                    <label className="label">Location</label>
                    <input value={form.location} onChange={(e) => setForm(f => ({...f, location: e.target.value}))} placeholder="Office / Zoom" className="input" />
                  </div>
                  <div>
                    <label className="label">Meeting URL</label>
                    <input value={form.meeting_url} onChange={(e) => setForm(f => ({...f, meeting_url: e.target.value}))} placeholder="https://meet.google.com/..." className="input" />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Description</label>
                    <textarea rows={2} value={form.description} onChange={(e) => setForm(f => ({...f, description: e.target.value}))} className="input resize-none" />
                  </div>
                  <div className="col-span-2 flex justify-end gap-3">
                    <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                    <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : "Create"}</button>
                  </div>
                </form>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
            ) : (
              <>
                <div>
                  <h2 className="text-lg font-semibold text-white mb-3">Upcoming ({upcoming.length})</h2>
                  <div className="space-y-3">
                    {upcoming.length === 0 && <p className="text-gray-500 text-sm">No upcoming appointments.</p>}
                    {upcoming.map((appt) => <AppointmentCard key={appt.id} appt={appt} onDelete={handleDelete} />)}
                  </div>
                </div>
                {past.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-3">Past ({past.length})</h2>
                    <div className="space-y-3">
                      {past.map((appt) => <AppointmentCard key={appt.id} appt={appt} onDelete={handleDelete} past />)}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}