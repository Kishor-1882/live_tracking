"use client";

import { Search, Calendar, MoreVertical, Eye, FileText, ArrowLeft, Phone, Mail, MapPin, MoreHorizontal } from "lucide-react";
import { useState, useEffect } from "react";
import MapWrapper from "../components/MapWrapper";
import { db } from "../../lib/firebase";
import { collection, query, where, onSnapshot, getDocs, doc } from "firebase/firestore";

interface ReportEntry {
  id: string;
  name: string;
  branch: string;
  avatar: string;
  phone: string;
  email: string;
  location: string;
  status: string;
  startLoc: string;
  endLoc: string;
  startKm: string;
  endKm: string;
  km: string;
  startPos: [number, number];
  endPos: [number, number];
  route: [number, number][];
}

const timelineData = [
  { 
    time: "09:00", 
    entries: [
      { name: "PANDIARAJ", address: "Rajapalayam New Bus Stand, SH 41, Intuc Nagar, Rajapalayam, Tamil Nadu 626117, India" },
      { name: "SANTHANA SELVAM", address: "239, sundharalingam nagar, Sempatty, Tamil Nadu 624707, India" },
      { name: "SHAHAN", address: "Siva nivas-3 Pachira, Andoorkonam, Kerala 695584, India" },
      { name: "ATHIS MURALI", address: "PGRF+Q23, Mukkudal, Tamil Nadu 627601, India" },
      { name: "RAJA MOHAMED", address: "231, G.M NAGAR, GM Nagar, Pulian Thoppu, Coimbatore, Tamil Nadu 641023, India" },
      { name: "ANANTHAN", address: "No location data for this hour" },
      { name: "KALERAAJ", address: "No location data for this hour" },
      { name: "PALAVESA KUMAR", address: "No location data for this hour" },
      { name: "ARUN NAGARAJAN", address: "17/8/3, Thiruvalluvar Nagar, Kanchipuram, Nattapettai, Tamil Nadu 631501, India" },
      { name: "ESWARAN", address: "21, Kottai Thalaivasal St, Kottumukala Periachavadi, Avarampatti, RJPM Avarampatti, Rajapalayam, Tamil Nadu 626117, India" },
      { name: "SOUNDAR RAJAN", address: "5, Second St, Rayapuram Extension, Rayapuram, Tiruppur, Tamil Nadu 641601, India" },
      { name: "PALANISAMY", address: "JMRM+G7J, Guruvareddiyur, Tamil Nadu 638504, India" },
      { name: "S.ARUN KUMAR", address: "No location data for this hour" },
      { name: "SUNDAR", address: "W47Q+8X7, Choolai Medu, Srinivasan Nagar, Vellore, Tamil Nadu 632001, India" },
      { name: "PUSHPARAJ", address: "No location data for this hour" },
    ]
  },
  {
    time: "11:00",
    entries: [
      { name: "PANDIARAJ", address: "No location data for this hour" },
      { name: "SANTHANA SELVAM", address: "9X6H+6C7, 22D, Thiruvalluvar Salai, opp. balaji bhavan hotel, Spencer Compound, Dindigul, Tamil Nadu 624003, India" },
    ]
  }
];

export default function TrackingReportPage() {
  const [view, setView] = useState<'main' | 'timeline' | 'details'>('main');
  const [reports, setReports] = useState<ReportEntry[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportEntry | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetchReports = async () => {
      // 1. Fetch all users
      const usersSnapshot = await getDocs(collection(db, "users"));
      const usersList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const reportEntries: ReportEntry[] = [];

      for (const user of usersList as any[]) {
        // 2. Fetch the specific dailyRecord for the selectedDate
        const dailyRecordRef = doc(db, `tracking/${user.id}/dailyRecords`, selectedDate);
        const recordSnap = await getDocs(query(collection(db, `tracking/${user.id}/dailyRecords`)));
        // Listening to the specific doc instead of getDocs might be better for real-time
      }
    };
    
    // Let's use a more efficient real-time listener
    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const users = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const newReports: ReportEntry[] = [];
      let pending = users.length;

      if (pending === 0) setReports([]);

      users.forEach((user: any) => {
        const recordRef = doc(db, `tracking/${user.id}/dailyRecords`, selectedDate);
        onSnapshot(recordRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            const startLoc = data.startLocation ? `${data.startLocation.lat.toFixed(4)}, ${data.startLocation.lng.toFixed(4)}` : "—";
            const endLoc = data.endLocation ? `${data.endLocation.lat.toFixed(4)}, ${data.endLocation.lng.toFixed(4)}` : "—";
            const startKm = data.startKm?.toString() || "N/A";
            const endKm = data.endKm?.toString() || "N/A";
            const km = (data.startKm !== undefined && data.endKm !== undefined) ? (data.endKm - data.startKm).toFixed(2) : "0.00";
            
            const route = (data.locations || []).map((l: any) => [l.lat, l.lng]);
            const startPos: [number, number] = data.startLocation 
              ? [data.startLocation.lat, data.startLocation.lng] 
              : (route.length > 0 ? route[0] : [10.3624, 77.9624]); // Fallback to Dindigul instead of 0,0
            
            const endPos: [number, number] = data.endLocation 
              ? [data.endLocation.lat, data.endLocation.lng] 
              : (route.length > 0 ? route[route.length - 1] : startPos);

            const entry: ReportEntry = {
              id: user.id,
              name: user.displayName || "Unknown",
              branch: user.branch || "General",
              avatar: user.profileImage || "https://i.pravatar.cc/150",
              phone: user.phoneNumber || user.contact || "N/A",
              email: user.email || "N/A",
              location: user.branch || "N/A",
              status: data.isTracking ? "Active" : "Offline",
              startLoc,
              endLoc,
              startKm,
              endKm,
              km,
              startPos,
              endPos,
              route
            };

            // Update or add
            setReports(prev => {
              const filtered = prev.filter(r => r.id !== entry.id);
              return [...filtered, entry];
            });
          }
        });
      });
    });

    return () => unsubUsers();
  }, [selectedDate]);

  if (view === 'details' && selectedReport) {
    return (
      <div className="fixed inset-0 z-50 flex bg-white dark:bg-zinc-950">
        {/* Left Sidebar */}
        <div className="w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full bg-white dark:bg-zinc-950">
          <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-3">
            <button onClick={() => setView('main')} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg transition-colors">
              <ArrowLeft size={20} className="text-zinc-500" />
            </button>
            <h2 className="font-bold text-zinc-800 dark:text-zinc-200">Tracking List</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {reports.map((item) => (
              <div 
                key={item.id}
                onClick={() => setSelectedReport(item)}
                className={`p-4 border-b border-zinc-50 dark:border-zinc-900 cursor-pointer transition-colors flex items-center gap-4 ${
                  selectedReport?.id === item.id ? "bg-indigo-50/50 dark:bg-indigo-900/10 border-l-4 border-l-indigo-600" : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
                }`}
              >
                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                    {item.name.charAt(0)}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate uppercase">{item.name}</h3>
                  <div className="flex items-center gap-1 mt-1">
                    <MapPin size={12} className="text-blue-500" />
                    <span className="text-[10px] text-zinc-500 truncate">{item.location}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative">
          <MapWrapper 
            center={selectedReport.startPos} 
            route={selectedReport.route}
            startPos={selectedReport.startPos}
            endPos={selectedReport.endPos}
          />
          
          {/* Info Card */}
          <div className="absolute top-6 right-6 w-[320px] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden z-[1000]">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-lg border border-indigo-100 dark:border-indigo-800">
                    {selectedReport.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-zinc-900 dark:text-white uppercase leading-tight">{selectedReport.name}</h2>
                    <span className="inline-flex items-center text-[10px] font-bold text-emerald-500 mt-1 uppercase tracking-wider">
                      ● Active
                    </span>
                  </div>
                </div>
                <button className="text-zinc-400 hover:text-zinc-600">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-zinc-500">
                  <Phone size={14} className="text-indigo-500" />
                  <span className="text-xs font-medium">{selectedReport.phone}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-500">
                  <Mail size={14} className="text-indigo-500" />
                  <span className="text-xs font-medium truncate">{selectedReport.email}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-500">
                  <MapPin size={14} className="text-rose-500" />
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-tight">{selectedReport.location}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mb-1">Start Km:</p>
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">{selectedReport.startKm}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mb-1">End Km:</p>
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">{selectedReport.endKm}</p>
                  </div>
                </div>
                <button className="w-full py-2.5 bg-white dark:bg-zinc-800 border-2 border-blue-500 text-blue-500 rounded-xl text-xs font-bold hover:bg-blue-50 transition-colors shadow-sm">
                  Total Distance: {selectedReport.km}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'timeline') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4">
          <button 
            onClick={() => setView('main')}
            className="w-fit p-1 text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">Tracking Reports</h1>
            <p className="text-sm text-zinc-500 mt-1">Manage and Optimize Your Sales Team Performance</p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden">
          <div className="flex items-center justify-between p-4 bg-zinc-100/50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input 
                type="text" 
                placeholder="Search" 
                className="h-10 w-[350px] rounded-xl border-none bg-transparent pl-10 pr-4 text-sm outline-none focus:ring-0 dark:text-white"
              />
            </div>
            <div className="relative group">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-hover:text-indigo-500 transition-colors" size={16} />
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-10 rounded-xl border-none bg-white dark:bg-zinc-800 pl-10 pr-4 text-sm font-medium text-zinc-600 outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-zinc-300 shadow-sm cursor-pointer"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-sm font-bold text-zinc-600 bg-zinc-50/50 dark:bg-zinc-900/30">
                  <th className="px-6 py-4 w-[150px]">Time</th>
                  <th className="px-6 py-4 w-[250px] border-l border-zinc-100 dark:border-zinc-800">Name</th>
                  <th className="px-6 py-4 border-l border-zinc-100 dark:border-zinc-800">Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {timelineData.map((group) => (
                  group.entries.map((entry, idx) => (
                    <tr key={`${group.time}-${entry.name}`} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-3 text-xs font-bold text-zinc-600">
                        {idx === 0 ? group.time : ""}
                      </td>
                      <td className="px-6 py-3 text-xs font-bold text-zinc-600 border-l border-zinc-100 dark:border-zinc-800">
                        {entry.name}
                      </td>
                      <td className="px-6 py-3 text-xs text-zinc-500 border-l border-zinc-100 dark:border-zinc-800">
                        <span className={entry.address === "No location data for this hour" ? "italic opacity-60" : ""}>
                          {entry.address}
                        </span>
                      </td>
                    </tr>
                  ))
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">Tracking Reports</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage and Optimize Your Sales Team Performance</p>
        </div>
        <button 
          onClick={() => setView('timeline')}
          className="flex items-center gap-2 rounded-xl bg-blue-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-100 transition-all hover:bg-blue-600 dark:shadow-none"
        >
          <FileText size={18} />
          TimeLine Reports
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden">
        <div className="flex items-center justify-between p-4 bg-zinc-100/50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input 
              type="text" 
              placeholder="Search" 
              className="h-10 w-[350px] rounded-xl border-none bg-transparent pl-10 pr-4 text-sm outline-none focus:ring-0 dark:text-white"
            />
          </div>
          <div className="relative group">
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-10 rounded-xl border-none bg-white dark:bg-zinc-800 pl-10 pr-4 text-sm font-medium text-zinc-600 outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-zinc-300 shadow-sm cursor-pointer"
            />
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-hover:text-indigo-500 transition-colors" size={16} />
          </div>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] uppercase tracking-widest font-bold text-zinc-500 bg-zinc-50/50 dark:bg-zinc-900/30">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Start Location</th>
                <th className="px-6 py-4">End Location</th>
                <th className="px-6 py-4">Total Km</th>
                <th className="px-6 py-4 text-center">Start Km</th>
                <th className="px-6 py-4 text-center">End Km</th>
                <th className="px-6 py-4">Branch</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {reports.map((row) => (
                <tr 
                  key={row.id} 
                  onClick={() => {
                    setSelectedReport(row);
                    setView('details');
                  }}
                  className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors group cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img src={row.avatar} className="h-10 w-10 rounded-full object-cover border border-zinc-200 shadow-sm" />
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200">{row.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[10px] leading-relaxed text-zinc-500 max-w-[200px]">
                      {row.startLoc}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[10px] leading-relaxed text-zinc-500 max-w-[200px]">
                      {row.endLoc}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300">{row.km}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {row.startKm && (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-600">
                        {row.startKm}
                        <Eye size={14} className="cursor-pointer hover:text-indigo-800" />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {row.endKm && (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-600">
                        {row.endKm}
                        <Eye size={14} className="cursor-pointer hover:text-indigo-800" />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{row.branch}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
