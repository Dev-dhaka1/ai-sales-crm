"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", company: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error("Password must be 8+ characters"); return; }
    setLoading(true);
    try {
      await register(form);
    } catch (err) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", backgroundColor: "#1f2937", border: "1px solid #374151",
    borderRadius: "8px", padding: "10px 16px", color: "#f1f5f9",
    outline: "none", boxSizing: "border-box", fontSize: "14px"
  };

  const labelStyle = {
    display: "block", color: "#d1d5db", fontSize: "14px",
    marginBottom: "6px", fontWeight: "500"
  };

  return (
    <div style={{
      minHeight: "100vh", backgroundColor: "#0a0a0f",
      display: "flex", alignItems: "center",
      justifyContent: "center", padding: "1rem", fontFamily: "sans-serif"
    }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginBottom: "32px" }}>
          <div style={{ height: "40px", width: "40px", borderRadius: "12px", backgroundColor: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "white", fontSize: "20px" }}>🤖</span>
          </div>
          <span style={{ fontSize: "24px", fontWeight: "bold", color: "white" }}>AI Sales CRM</span>
        </div>

        <div style={{ backgroundColor: "#111827", border: "1px solid #1f2937", borderRadius: "16px", padding: "32px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "white", marginBottom: "4px" }}>Create account</h1>
          <p style={{ color: "#6b7280", marginBottom: "24px" }}>Start automating your sales with AI</p>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "16px" }}>
              <label style={labelStyle}>Full Name</label>
              <input type="text" required value={form.full_name}
                onChange={(e) => setForm(f => ({ ...f, full_name: e.target.value }))}
                placeholder="John Smith" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "16px" }}>
              <label style={labelStyle}>Email</label>
              <input type="email" required value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@company.com" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "16px" }}>
              <label style={labelStyle}>Company (optional)</label>
              <input type="text" value={form.company}
                onChange={(e) => setForm(f => ({ ...f, company: e.target.value }))}
                placeholder="Your Agency" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "24px" }}>
              <label style={labelStyle}>Password (min 8 chars)</label>
              <input type="password" required minLength={8} value={form.password}
                onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••" style={inputStyle} />
            </div>
            <button type="submit" disabled={loading} style={{
              width: "100%", backgroundColor: "#4f46e5", color: "white",
              fontWeight: "600", padding: "12px", borderRadius: "8px",
              border: "none", cursor: loading ? "not-allowed" : "pointer",
              fontSize: "16px", opacity: loading ? 0.7 : 1
            }}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", color: "#6b7280", marginTop: "24px", fontSize: "14px" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#6366f1", fontWeight: "500", textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}