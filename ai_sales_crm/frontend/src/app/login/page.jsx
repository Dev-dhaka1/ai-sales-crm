"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      toast.error(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: "#0a0a0f",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "1rem",
      fontFamily: "sans-serif"
    }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", marginBottom: "32px" }}>
          <div style={{
            height: "40px", width: "40px", borderRadius: "12px",
            backgroundColor: "#4f46e5", display: "flex",
            alignItems: "center", justifyContent: "center"
          }}>
            <span style={{ color: "white", fontSize: "20px" }}>🤖</span>
          </div>
          <span style={{ fontSize: "24px", fontWeight: "bold", color: "white" }}>AI Sales CRM</span>
        </div>

        {/* Card */}
        <div style={{
          backgroundColor: "#111827", border: "1px solid #1f2937",
          borderRadius: "16px", padding: "32px"
        }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "white", marginBottom: "4px" }}>
            Welcome back
          </h1>
          <p style={{ color: "#6b7280", marginBottom: "24px" }}>Sign in to your account</p>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", color: "#d1d5db", fontSize: "14px", marginBottom: "6px", fontWeight: "500" }}>
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@company.com"
                style={{
                  width: "100%", backgroundColor: "#1f2937", border: "1px solid #374151",
                  borderRadius: "8px", padding: "10px 16px", color: "#f1f5f9",
                  outline: "none", boxSizing: "border-box", fontSize: "14px"
                }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", color: "#d1d5db", fontSize: "14px", marginBottom: "6px", fontWeight: "500" }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  style={{
                    width: "100%", backgroundColor: "#1f2937", border: "1px solid #374151",
                    borderRadius: "8px", padding: "10px 40px 10px 16px", color: "#f1f5f9",
                    outline: "none", boxSizing: "border-box", fontSize: "14px"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute", right: "12px", top: "50%",
                    transform: "translateY(-50%)", background: "none",
                    border: "none", color: "#6b7280", cursor: "pointer"
                  }}
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div style={{ textAlign: "right", marginBottom: "20px" }}>
              <Link href="/forgot-password" style={{ color: "#6366f1", fontSize: "14px", textDecoration: "none" }}>
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%", backgroundColor: loading ? "#4338ca" : "#4f46e5",
                color: "white", fontWeight: "600", padding: "12px",
                borderRadius: "8px", border: "none", cursor: loading ? "not-allowed" : "pointer",
                fontSize: "16px", opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", color: "#6b7280", marginTop: "24px", fontSize: "14px" }}>
          Don't have an account?{" "}
          <Link href="/register" style={{ color: "#6366f1", fontWeight: "500", textDecoration: "none" }}>
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}