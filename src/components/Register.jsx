import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api";

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "", role: "User" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await API.post("/auth/register", formData);
      setSuccess("Account registered successfully! Redirecting to credentials gateway...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Registration sequence failed.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-950 p-8 rounded-2xl border border-slate-800 shadow-2xl">
        <h2 className="text-xl font-black text-white text-center tracking-tight mb-2">Create Security Account</h2>
        <p className="text-xs text-slate-400 text-center mb-6">Enroll structural operators into the database directory instance.</p>
        
        {error && <div className="mb-4 text-xs bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl font-medium">⚠ {error}</div>}
        {success && <div className="mb-4 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl font-medium">✓ {success}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Operator Username</label>
            <input type="text" name="username" required onChange={handleChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
          </div>
          <div>
            <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Security Access Password</label>
            <input type="password" name="password" required onChange={handleChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
          </div>
          <div>
            <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Assigned Platform Role</label>
            <select name="role" value={formData.role} onChange={handleChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500">
              <option value="User">Regular User (Read Only)</option>
              <option value="SafetyOfficer">Safety Officer (Log Audits)</option>
              <option value="Admin">System Administrator (Full Access)</option>
            </select>
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold hover:brightness-110 transition-all shadow-md">
            Complete Registration
          </button>
        </form>
        <p className="mt-6 text-center text-slate-500 text-xs">Already registered? <Link to="/login" className="text-amber-500 hover:underline">Sign In</Link></p>
      </div>
    </div>
  );
}