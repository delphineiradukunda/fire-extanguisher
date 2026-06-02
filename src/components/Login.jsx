import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api";

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await API.post("/auth/login", formData);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid account profile keys match execution.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-950 p-8 rounded-2xl border border-slate-800 shadow-2xl">
        <h2 className="text-xl font-black text-white text-center tracking-tight mb-2">FEMS Security Access</h2>
        <p className="text-xs text-slate-400 text-center mb-6">Fire Infrastructure Management System Workspace Gateway.</p>

        {error && <div className="mb-4 text-xs bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl font-medium">⚠ {error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Username</label>
            <input type="text" name="username" required onChange={handleChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
          </div>
          <div>
            <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Password</label>
            <input type="password" name="password" required onChange={handleChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold hover:brightness-110 transition-all shadow-md">
            Authorize Gateway Login
          </button>
        </form>
        <p className="mt-6 text-center text-slate-500 text-xs">Need permissions? <Link to="/register" className="text-amber-500 hover:underline">Register Operator Profile</Link></p>
      </div>
    </div>
  );
}