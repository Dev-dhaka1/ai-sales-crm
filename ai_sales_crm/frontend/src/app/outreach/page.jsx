"use client";

import { useState, useEffect } from "react";
import { leadsAPI, aiAPI } from "@/services/api";
import Navbar from "@/components/Navbar/Navbar";
import LoadingSpinner from "@/components/Common/LoadingSpinner";
import Sidebar from "@/components/Sidebar/Sidebar";
import ProtectedRoute from "@/components/Common/ProtectedRoute";
import toast from "react-hot-toast";
import { Wand2, Send, Copy, RefreshCw } from "lucide-react";

const MESSAGE_TYPES = [
  { value: "cold_email", label: "Cold Email" },
  { value: "followup_email", label: "Follow-up Email" },
  { value: "linkedin_message", label: "LinkedIn Message" },
];

export default function OutreachPage() {
  const [leads, setLeads] = useState([]);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [messageType, setMessageType] = useState("cold_email");
  const [context, setContext] = useState("");
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [generatedMessage, setGeneratedMessage] = useState(null);

  useEffect(() => {
    leadsAPI.list({ per_page: 100 }).then((d) => setLeads(d.leads)).catch(console.error);
  }, []);

  const handleGenerate = async () => {
    if (!selectedLeadId) { toast.error("Select a lead first"); return; }
    setGenerating(true);
    try {
      const msg = await aiAPI.generateMessage({ lead_id: selectedLeadId, type: messageType, additional_context: context });
      setGeneratedMessage(msg);
      toast.success("Message generated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSend = async () => {
    if (!generatedMessage?.id) return;
    setSending(true);
    try {
      await aiAPI.sendMessage(generatedMessage.id);
      toast.success("Email sent!");
      setGeneratedMessage((m) => ({ ...m, is_sent: true }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const copyToClipboard = () => {
    const text = generatedMessage?.subject
      ? `Subject: ${generatedMessage.subject}\n\n${generatedMessage.body}`
      : generatedMessage?.body || "";
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  return (
    <ProtectedRoute>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-64 overflow-y-auto bg-gray-950">
          <Navbar title="Outreach" />
          <div className="p-6 max-w-4xl space-y-6">
            <div className="card space-y-5">
              <h2 className="text-lg font-semibold text-white">Generate AI Outreach</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Select Lead</label>
                  <select value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)} className="input">
                    <option value="">— Choose a lead —</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.first_name} {l.last_name || ""} {l.company ? `· ${l.company}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Message Type</label>
                  <select value={messageType} onChange={(e) => setMessageType(e.target.value)} className="input">
                    {MESSAGE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Additional Context (optional)</label>
                <textarea rows={2} value={context} onChange={(e) => setContext(e.target.value)}
                  placeholder="e.g. They recently raised Series A..." className="input resize-none" />
              </div>
              <button onClick={handleGenerate} disabled={generating || !selectedLeadId} className="btn-primary flex items-center gap-2">
                {generating ? <LoadingSpinner size="sm" /> : <Wand2 className="h-4 w-4" />}
                {generating ? "Generating..." : "Generate Message"}
              </button>
            </div>

            {generatedMessage && (
              <div className="card space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">Generated Message</h3>
                  <div className="flex gap-2">
                    <button onClick={copyToClipboard} className="btn-secondary flex items-center gap-1.5 text-sm py-1.5">
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                    <button onClick={handleGenerate} disabled={generating} className="btn-secondary flex items-center gap-1.5 text-sm py-1.5">
                      <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                    </button>
                    {!generatedMessage.is_sent && messageType !== "linkedin_message" && (
                      <button onClick={handleSend} disabled={sending} className="btn-primary flex items-center gap-1.5 text-sm py-1.5">
                        {sending ? <LoadingSpinner size="sm" /> : <Send className="h-3.5 w-3.5" />}
                        Send Email
                      </button>
                    )}
                  </div>
                </div>
                {generatedMessage.subject && (
                  <div className="bg-gray-800 rounded-lg px-4 py-2">
                    <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">Subject</span>
                    <p className="text-white mt-0.5">{generatedMessage.subject}</p>
                  </div>
                )}
                <div className="bg-gray-800 rounded-lg px-4 py-3">
                  <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">Body</span>
                  <pre className="text-gray-200 mt-1 whitespace-pre-wrap text-sm font-sans leading-relaxed">
                    {generatedMessage.body}
                  </pre>
                </div>
                {generatedMessage.is_sent && (
                  <div className="flex items-center gap-2 text-green-400 text-sm">
                    <span className="h-2 w-2 rounded-full bg-green-400 inline-block" /> Email sent successfully
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}