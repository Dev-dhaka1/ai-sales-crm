"use client";

import { useEffect, useState } from "react";
import { settingsAPI, usersAPI } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/Navbar/Navbar";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import toast from "react-hot-toast";
import { Save } from "lucide-react";

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({ full_name: "", company: "", role: "" });
  const [aiSettings, setAiSettings] = useState({ ai_tone: "professional", ai_language: "English", qualification_threshold: 60, email_signature: "" });
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setProfile({ full_name: user.full_name || "", company: user.company || "", role: user.role || "" });
    settingsAPI.get().then((s) => setAiSettings({
      ai_tone: s.ai_tone || "professional",
      ai_language: s.ai_language || "English",
      qualification_threshold: s.qualification_threshold || 60,
      email_signature: s.email_signature || "",
    }));
  }, [user]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const updated = await usersAPI.updateMe(profile);
      updateUser(updated);
      toast.success("Profile updated!");
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleSaveAI = async () => {
    setSaving(true);
    try {
      await settingsAPI.update(aiSettings);
      toast.success("AI settings saved!");
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!passwords.current_password || !passwords.new_password) { toast.error("Fill in both fields."); return; }
    setSaving(true);
    try {
      await usersAPI.changePassword(passwords);
      toast.success("Password changed!");
      setPasswords({ current_password: "", new_password: "" });
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const Section = ({ title, children, onSave }) => (
    <div className="card space-y-4">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {children}
      {onSave && (
        <div className="pt-2 flex justify-end">
          <button onClick={onSave} disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Settings" />
          <div className="p-6 max-w-2xl space-y-6">
            <Section title="Profile" onSave={handleSaveProfile}>
              <div><label className="label">Full Name</label><input value={profile.full_name} onChange={(e) => setProfile(p => ({...p, full_name: e.target.value}))} className="input" /></div>
              <div><label className="label">Company</label><input value={profile.company} onChange={(e) => setProfile(p => ({...p, company: e.target.value}))} className="input" /></div>
              <div><label className="label">Role</label><input value={profile.role} onChange={(e) => setProfile(p => ({...p, role: e.target.value}))} placeholder="e.g. Founder" className="input" /></div>
              <p className="text-sm text-gray-500">Email: {user?.email} · cannot be changed</p>
            </Section>

            <Section title="AI Settings" onSave={handleSaveAI}>
              <div>
                <label className="label">AI Tone</label>
                <select value={aiSettings.ai_tone} onChange={(e) => setAiSettings(s => ({...s, ai_tone: e.target.value}))} className="input">
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                </select>
              </div>
              <div>
                <label className="label">Language</label>
                <select value={aiSettings.ai_language} onChange={(e) => setAiSettings(s => ({...s, ai_language: e.target.value}))} className="input">
                  {["English","Spanish","French","German","Portuguese"].map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Qualification Threshold (%)</label>
                <input type="number" min={0} max={100} value={aiSettings.qualification_threshold} onChange={(e) => setAiSettings(s => ({...s, qualification_threshold: Number(e.target.value)}))} className="input" />
              </div>
              <div>
                <label className="label">Email Signature</label>
                <textarea rows={3} value={aiSettings.email_signature} onChange={(e) => setAiSettings(s => ({...s, email_signature: e.target.value}))} className="input resize-none" />
              </div>
            </Section>

            <Section title="Change Password" onSave={handleChangePassword}>
              <div><label className="label">Current Password</label><input type="password" value={passwords.current_password} onChange={(e) => setPasswords(p => ({...p, current_password: e.target.value}))} className="input" /></div>
              <div><label className="label">New Password</label><input type="password" value={passwords.new_password} onChange={(e) => setPasswords(p => ({...p, new_password: e.target.value}))} className="input" /></div>
            </Section>

            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-2">Account</h2>
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="text-gray-300">Plan: <span className="text-indigo-400 font-semibold capitalize">{user?.plan}</span></p>
                  <p className="text-gray-500 mt-0.5">Leads: {user?.leads_quota} · AI runs: {user?.ai_runs_quota}</p>
                </div>
                <button className="btn-primary py-1.5 px-3 text-sm">Upgrade Plan</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}