"use client";

import { useState } from "react";
import { authAPI } from "@/services/api";
import Link from "next/link";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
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
          {sent ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "48px", marginBottom: "16px" }}>✅</div>
              <h2 style={{ color: "white", fontSize: "20px", fontWeight: "bold" }}>Check your email</h2>
              <p style={{ color: "#6b7280", marginTop: "8px" }}>Reset link sent to {email}</p>
              <Link href="/login">
                <button style={{ marginTop: "24px", backgroundColor: "#4f46e5", color: "white", padding: "10px 24px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "600" }}>
                  Back to Login
                </button>
              </Link>
            </div>
          ) : (
            <>
              <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "white", marginBottom: "4px" }}>Reset password</h1>
              <p style={{ color: "#6b7280", marginBottom: "24px" }}>We'll send a reset link to your email</p>
              <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "16px" }}>
                  <label style={{ display: "block", color: "#d1d5db", fontSize: "14px", marginBottom: "6px" }}>Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    style={{ width: "100%", backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px", padding: "10px 16px", color: "#f1f5f9", outline: "none", boxSizing: "border-box" }} />
                </div>
                <button type="submit" disabled={loading} style={{ width: "100%", backgroundColor: "#4f46e5", color: "white", fontWeight: "600", padding: "12px", borderRadius: "8px", border: "none", cursor: "pointer" }}>
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>
            </>
          )}
        </div>
        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <Link href="/login" style={{ color: "#6366f1", fontSize: "14px" }}>← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}