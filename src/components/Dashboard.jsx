import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const userRole = user.role || "";

  // Workstation System Controllers
  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Relational Memory Arrays matching MySQL Tables Exactly
  const [analytics, setAnalytics] = useState({ total: 0, active: 0, expired: 0, maintenance: 0, upcomingInspections: 0 });
  const [locations, setLocations] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [refills, setRefills] = useState([]);

  // Controlled Unified Input Sheet Payload
  const [formData, setFormData] = useState({});

  const clearAlerts = () => { setErrorMessage(""); setSuccessMessage(""); };

  // LIVE DATA PIPELINE SYNCHRONIZATION WITH BACKEND
  const fetchData = async () => {
    setIsLoading(true);
    clearAlerts();
    try {
      if (activeTab === "dashboard") {
        const res = await API.get("/dashboard");
        setAnalytics(res.data);
      } else {
        const res = await API.get(`/${activeTab}`);
        if (activeTab === "locations") setLocations(res.data);
        if (activeTab === "extinguishers") setExtinguishers(res.data);
        if (activeTab === "inspections") setInspections(res.data);
        if (activeTab === "maintenance") setMaintenance(res.data);
        if (activeTab === "refills") setRefills(res.data);

        // Keep local relation tables updated to populate selection forms smoothly
        const locs = await API.get("/locations");
        setLocations(locs.data);
        const exts = await API.get("/extinguishers");
        setExtinguishers(exts.data);
      }
    } catch (err) {
      setErrorMessage("Live table data synchronization failed. Please refresh your session token.");
    } finally { setIsLoading(false); }
  };

  useEffect(() => { 
    if (!localStorage.getItem("token")) { 
      navigate("/login"); 
    } else { 
      fetchData(); 
    } 
  }, [activeTab]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // HYDRATE CHOSEN DATA FIELDS INTO ACTIVE FORM METRICS
  const handleEditClick = (row) => {
    clearAlerts();
    setEditingId(row.id);
    setIsEditMode(true);
    setFormData({
      ...row,
      manufacture_date: row.manufacture_date ? row.manufacture_date.split("T")[0] : "",
      expiry_date: row.expiry_date ? row.expiry_date.split("T")[0] : "",
    });
    setIsFormOpen(true);
  };

  // ASSET ELIMINATION PROCESSOR ROUTED TO METHOD: DELETE
  const handleDeleteClick = async (id) => {
    if (!window.confirm("Are you sure you want to delete this specific record from your database?")) return;
    try {
      await API.delete(`/extinguishers/${id}`);
      setSuccessMessage("Asset index removed successfully.");
      fetchData();
    } catch (err) { 
      setErrorMessage(err.response?.data?.message || "Action rejected. Admin scope authorization token missing."); 
    }
  };

  // CENTRAL ROUTING SUBMISSION HANDLER: STREAMING JSON OBJECTS TO CORRESPONDING ENDPOINTS
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    clearAlerts();
    try {
      if (activeTab === "locations") {
        await API.post("/locations", { location_name: formData.location_name });
      } 
      else if (activeTab === "extinguishers") {
        const payload = { 
          extinguisher_code: formData.extinguisher_code,
          type: formData.type,
          capacity: formData.capacity,
          location_id: parseInt(formData.location_id, 10), 
          manufacture_date: formData.manufacture_date,
          expiry_date: formData.expiry_date,
          status: formData.status || "Active"
        };
        
        if (isEditMode) {
          await API.put(`/extinguishers/${editingId}`, payload);
        } else {
          await API.post("/extinguishers", payload);
        }
      } 
      else if (activeTab === "inspections") {
        await API.post("/inspections", {
          extinguisher_id: parseInt(formData.extinguisher_id, 10),
          inspection_date: formData.inspection_date,
          inspector_name: formData.inspector_name,
          remarks: formData.remarks,
          next_inspection: formData.next_inspection
        });
      } 
      else if (activeTab === "maintenance") {
        await API.post("/maintenance", {
          extinguisher_id: parseInt(formData.extinguisher_id, 10),
          maintenance_date: formData.maintenance_date,
          description: formData.description,
          next_maintenance: formData.next_maintenance
        });
      } 
      else if (activeTab === "refills") {
        await API.post("/refills", {
          extinguisher_id: parseInt(formData.extinguisher_id, 10),
          refill_date: formData.refill_date,
          next_refill_date: formData.next_refill_date
        });
      }

      setSuccessMessage(`New record committed cleanly to your live ${activeTab} schema.`);
      setFormData({});
      setIsFormOpen(false);
      setIsEditMode(false);
      fetchData();
    } catch (err) { 
      setErrorMessage(err.response?.data?.message || "Operation unauthorized under current safety role clearance signature."); 
    }
  };

  // UPDATED PERMISSION INTERCEPTOR MATCHED TO BACKEND ROLE REQUIREMENTS
  const canInsertRecord = () => {
    if (activeTab === "locations") return true; 
    if (activeTab === "extinguishers") return userRole === "Admin" || userRole === "SafetyOfficer"; // Matches backend!
    return userRole === "Admin" || userRole === "SafetyOfficer";
  };

  const filterData = (arr) => {
    if (!searchQuery) return arr;
    return arr.filter(item => Object.values(item).some(v => String(v).toLowerCase().includes(searchQuery.toLowerCase())));
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased">
      {/* Top Main Navigation Header Bar */}
      <nav className="bg-slate-950 border-b border-slate-800 sticky top-0 z-40 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="rounded bg-amber-500 px-2 py-1 text-slate-950 font-black text-xs">FEMS</div>
          <span className="text-sm font-bold tracking-tight text-white">Infrastructure Operational Console</span>
        </div>
        <div className="flex items-center space-x-4 text-xs">
          <div className="text-right">
            <p className="font-bold text-slate-200">{user.username}</p>
            <p className="text-[10px] uppercase font-mono text-amber-500 font-black tracking-wider">{userRole}</p>
          </div>
          <button onClick={() => { localStorage.clear(); navigate("/login"); }} className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 border border-slate-700 text-slate-300 font-bold rounded-lg transition-all">
            Sign Out
          </button>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {errorMessage && <div className="mb-4 rounded-xl bg-red-500/10 p-4 text-xs font-medium text-red-400 border border-red-500/20">⚠ {errorMessage}</div>}
        {successMessage && <div className="mb-4 rounded-xl bg-emerald-500/10 p-4 text-xs font-medium text-emerald-400 border border-emerald-500/20">✓ {successMessage}</div>}

        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white capitalize">{activeTab} Workstation</h1>
            <p className="text-xs text-slate-400">Direct transmission established with localized data schemas.</p>
          </div>
          {activeTab !== "dashboard" && (
            <div className="flex items-center gap-3">
              <input type="text" placeholder="Search entries..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500" />
              {canInsertRecord() && <button onClick={() => { clearAlerts(); setFormData({}); setIsEditMode(false); setIsFormOpen(true); }} className="bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 px-4 py-2 rounded-xl font-bold text-xs hover:brightness-110 shadow transition-all">+ Create Entry</button>}
            </div>
          )}
        </div>

        {/* Dynamic Navigation Tab Row Panels */}
        <div className="mb-8 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {["dashboard", "locations", "extinguishers", "inspections", "maintenance", "refills"].map((tab) => (
            <button key={tab} onClick={() => { setActiveTab(tab); setSearchQuery(""); clearAlerts(); }} className={`rounded-xl px-4 py-2 text-xs font-bold capitalize transition-all ${activeTab === tab ? "bg-amber-500 text-slate-950 shadow" : "bg-slate-950 text-slate-400 hover:bg-slate-800 border border-slate-800"}`}>{tab}</button>
          ))}
        </div>

        {/* DISPLAY BLOCK 1: GLOBAL PLATFORM ANALYTICS */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800"><p className="font-mono text-slate-400 font-bold uppercase">Total Inventory</p><h2 className="text-2xl font-black mt-2 text-white">{analytics.total}</h2></div>
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800"><p className="font-mono text-emerald-400 font-bold uppercase">Active Status</p><h2 className="text-2xl font-black mt-2 text-emerald-400">{analytics.active}</h2></div>
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800"><p className="font-mono text-red-400 font-bold uppercase">Expired Assets</p><h2 className="text-2xl font-black mt-2 text-red-500">{analytics.expired}</h2></div>
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800"><p className="font-mono text-amber-400 font-bold uppercase">Under Repair</p><h2 className="text-2xl font-black mt-2 text-amber-500">{analytics.maintenance}</h2></div>
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800"><p className="font-mono text-sky-400 font-bold uppercase">Upcoming Audits</p><h2 className="text-2xl font-black mt-2 text-sky-400">{analytics.upcomingInspections}</h2></div>
          </div>
        )}

        {/* DISPLAY BLOCK 2: MODULAR RENDER GRID FOR RELATIONAL READS */}
        {activeTab !== "dashboard" && (
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-xs shadow-sm">
            {isLoading ? (
              <div className="py-12 text-center text-slate-500">Querying live server table matrices...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left table-auto divide-y divide-slate-800">
                  <thead className="bg-slate-900 font-mono text-[10px] uppercase text-slate-400 tracking-wider">
                    {activeTab === "locations" && <tr><th className="px-6 py-4">ID Key Reference</th><th className="px-6 py-4">Assigned Location Name/Zone Code</th></tr>}
                    {activeTab === "extinguishers" && <tr><th className="px-6 py-4">ID</th><th className="px-6 py-4">Asset Code</th><th className="px-6 py-4">Composition Type</th><th className="px-6 py-4">Capacity</th><th className="px-6 py-4">Location Zone</th><th className="px-6 py-4">Mfg Date</th><th className="px-6 py-4">Exp Date</th><th className="px-6 py-4">Status</th>{userRole === "Admin" && <th className="px-6 py-4 text-center">Row Actions</th>}</tr>}
                    {activeTab === "inspections" && <tr><th className="px-6 py-4">Log ID</th><th className="px-6 py-4">Target Extinguisher Code</th><th className="px-6 py-4">Inspection Date</th><th className="px-6 py-4">Assigned Inspector</th><th className="px-6 py-4">Remarks Logs Summary</th><th className="px-6 py-4">Next Inspection Window</th></tr>}
                    {activeTab === "maintenance" && <tr><th className="px-6 py-4">Log ID</th><th className="px-6 py-4">Target Extinguisher Code</th><th className="px-6 py-4">Repair Date</th><th className="px-6 py-4">Work Description Log</th><th className="px-6 py-4">Next Maintenance Lock Window</th></tr>}
                    {activeTab === "refills" && <tr><th className="px-6 py-4">Log ID</th><th className="px-6 py-4">Target Extinguisher Code</th><th className="px-6 py-4">Refill Date</th><th className="px-6 py-4">Next Required Service Target</th></tr>}
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-medium text-slate-300">
                    {activeTab === "locations" && filterData(locations).map(row => (
                      <tr key={row.id} className="hover:bg-slate-900/40"><td className="px-6 py-4 font-mono text-slate-500">{row.id}</td><td className="px-6 py-4 text-slate-200 font-bold">{row.location_name}</td></tr>
                    ))}
                    {activeTab === "extinguishers" && filterData(extinguishers).map(row => (
                      <tr key={row.id} className="hover:bg-slate-900/40">
                        <td className="px-6 py-4 font-mono text-slate-500">{row.id}</td>
                        <td className="px-6 py-4 text-slate-100 font-bold">{row.extinguisher_code}</td>
                        <td className="px-6 py-4">{row.type}</td>
                        <td className="px-6 py-4 font-mono">{row.capacity}</td>
                        <td className="px-6 py-4 text-amber-400 font-bold">{row.location_name || "Unassigned Storage Zone"}</td>
                        <td className="px-6 py-4 font-mono">{row.manufacture_date?.split("T")[0]}</td>
                        <td className="px-6 py-4 font-mono">{row.expiry_date?.split("T")[0]}</td>
                        <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded font-black text-[9px] uppercase ${row.status === "Active" ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>{row.status}</span></td>
                        {userRole === "Admin" && (
                          <td className="px-6 py-4 text-center whitespace-nowrap space-x-2">
                            <button onClick={() => handleEditClick(row)} className="px-2 py-1 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500 hover:text-slate-950 font-bold text-[10px] uppercase">Edit</button>
                            <button onClick={() => handleDeleteClick(row.id)} className="px-2 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-slate-950 font-bold text-[10px] uppercase">Delete</button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {activeTab === "inspections" && filterData(inspections).map(row => (
                      <tr key={row.id} className="hover:bg-slate-900/40"><td className="px-6 py-4 font-mono text-slate-500">{row.id}</td><td className="px-6 py-4 text-white font-bold">{row.extinguisher_code}</td><td className="px-6 py-4 font-mono">{row.inspection_date?.split("T")[0]}</td><td className="px-6 py-4 text-slate-200">{row.inspector_name}</td><td className="px-6 py-4 text-slate-400 max-w-xs truncate">{row.remarks}</td><td className="px-6 py-4 font-mono text-amber-500">{row.next_inspection?.split("T")[0]}</td></tr>
                    ))}
                    {activeTab === "maintenance" && filterData(maintenance).map(row => (
                      <tr key={row.id} className="hover:bg-slate-900/40"><td className="px-6 py-4 font-mono text-slate-500">{row.id}</td><td className="px-6 py-4 text-white font-bold">{row.extinguisher_code}</td><td className="px-6 py-4 font-mono">{row.maintenance_date?.split("T")[0]}</td><td className="px-6 py-4 text-slate-400 max-w-xs truncate">{row.description}</td><td className="px-6 py-4 font-mono text-amber-500">{row.next_maintenance?.split("T")[0]}</td></tr>
                    ))}
                    {activeTab === "refills" && filterData(refills).map(row => (
                      <tr key={row.id} className="hover:bg-slate-900/40"><td className="px-6 py-4 font-mono text-slate-500">{row.id}</td><td className="px-6 py-4 text-white font-bold">{row.extinguisher_code}</td><td className="px-6 py-4 font-mono">{row.refill_date?.split("T")[0]}</td><td className="px-6 py-4 font-mono text-amber-500">{row.next_refill_date?.split("T")[0]}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* CENTRAL MODULAR SCHEDULING ENTRY FORM DIALOG */}
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-2xl bg-slate-900 p-6 border border-slate-800 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
                <h3 className="text-xs font-bold text-slate-200 font-mono uppercase tracking-wider">{isEditMode ? "Modify" : "New"} {activeTab} Data Entry Form</h3>
                <button onClick={() => { setIsFormOpen(false); setIsEditMode(false); }} className="text-slate-500 text-xs font-bold font-mono">✕ CLOSE</button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                {/* 1. LAYER SUBMISSION MAP FOR LOCATIONS */}
                {activeTab === "locations" && (
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Location Code Name / Zone Identifier</label>
                    <input type="text" name="location_name" required value={formData.location_name || ""} placeholder="e.g. Server Room Block B" onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
                  </div>
                )}

                {/* 2. LAYER SUBMISSION MAP FOR THE CORE INVENTORY */}
                {activeTab === "extinguishers" && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Extinguisher Code</label>
                        <input type="text" name="extinguisher_code" required value={formData.extinguisher_code || ""} placeholder="FE-CO2-09" onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500" />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Chemical Base composition</label>
                        <select name="type" required value={formData.type || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none focus:border-amber-500">
                          <option value="">Select Chemical Type</option>
                          <option value="CO2">CO2</option>
                          <option value="Dry Powder">Dry Powder</option>
                          <option value="Foam">Foam</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Capacity Metric</label>
                        <input type="text" name="capacity" required value={formData.capacity || ""} placeholder="e.g. 6kg" onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none" />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Relational Placement Zone</label>
                        <select name="location_id" required value={formData.location_id || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none">
                          <option value="">Choose Dynamic Location</option>
                          {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.location_name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Manufacture Date</label>
                        <input type="date" name="manufacture_date" required value={formData.manufacture_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Recertification Expiry Date</label>
                        <input type="date" name="expiry_date" required value={formData.expiry_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Status Profile State</label>
                      <select name="status" value={formData.status || "Active"} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none">
                        <option value="Active">Active</option>
                        <option value="Expired">Expired</option>
                        <option value="Under Maintenance">Under Maintenance</option>
                      </select>
                    </div>
                  </>
                )}

                {/* 3. SUBMISSION INTERFACES FOR LOG TRANSACTIONS (INSPECTIONS, REFILLS, MAINTENANCE) */}
                {["inspections", "maintenance", "refills"].includes(activeTab) && (
                  <>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Select Target Extinguisher Asset</label>
                      <select name="extinguisher_id" required value={formData.extinguisher_id || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none">
                        <option value="">Choose Code Reference ID</option>
                        {extinguishers.map(ext => (
                          <option key={ext.id} value={ext.id}>{ext.extinguisher_code} (Database ID: {ext.id})</option>
                        ))}
                      </select>
                    </div>

                    {activeTab === "inspections" && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Inspection Execution Date</label><input type="date" name="inspection_date" required value={formData.inspection_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                          <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Next Recertification Date</label><input type="date" name="next_inspection" required value={formData.next_inspection || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                        </div>
                        <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Inspector Name Identifier</label><input type="text" name="inspector_name" required value={formData.inspector_name || ""} placeholder="Operator Identity" onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none" /></div>
                        <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Remarks Logs Summary</label><textarea name="remarks" required value={formData.remarks || ""} placeholder="Passes pressure metrics verification safely..." onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none h-20 resize-none" /></div>
                      </>
                    )}

                    {activeTab === "maintenance" && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Repair Date</label><input type="date" name="maintenance_date" required value={formData.maintenance_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                          <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Next Lock Due Date</label><input type="date" name="next_maintenance" required value={formData.next_maintenance || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                        </div>
                        <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Work Description Log</label><textarea name="description" required value={formData.description || ""} placeholder="Replaced cylinder configuration component seals..." onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100 focus:outline-none h-20 resize-none" /></div>
                      </>
                    )}

                    {activeTab === "refills" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Refill Execution Date</label><input type="date" name="refill_date" required value={formData.refill_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                        <div><label className="text-[10px] font-mono uppercase text-slate-400 font-bold">Next Required Service Target</label><input type="date" name="next_refill_date" required value={formData.next_refill_date || ""} onChange={handleInputChange} className="mt-1.5 block w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-100" /></div>
                      </div>
                    )}
                  </>
                )}

                {/* Submittal and Close triggers */}
                <div className="flex justify-end gap-3 border-t border-slate-800 pt-4 mt-6">
                  <button type="button" onClick={() => { setIsFormOpen(false); setIsEditMode(false); }} className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 font-bold text-slate-400 hover:text-slate-200">Cancel</button>
                  <button type="submit" className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-slate-950 hover:brightness-110 shadow">Commit Schema Log</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}