"use client";

import { Users, MapPin, Navigation, TrendingUp, MoreHorizontal, Search } from "lucide-react";
import { useState, useEffect } from "react";
import MapWrapper from "../components/MapWrapper";
import { db } from "../../lib/firebase";
import { collection, query, where, onSnapshot, getDocs } from "firebase/firestore";

interface DashboardUser {
  id: string;
  displayName?: string;
  branch?: string;
  profileImage?: string;
  isTracking?: boolean;
  isBreak?: boolean;
  lat?: number;
  lng?: number;
  startLocation?: { lat: number; lng: number };
  endLocation?: { lat: number; lng: number };
  startKm?: number;
  endKm?: number;
  lastRecordDate?: string;
}

// No mock data - using real Firestore data

const branches = ["All Branches", "Chennai", "Coimbatore", "Dindigul", "Thoothukudi", "Trichy", "Nagercoil", "Madurai"];

export default function DashboardPage() {
  const [selectedBranch, setSelectedBranch] = useState("All Branches");
  const [mapCenter, setMapCenter] = useState<[number, number] | undefined>(undefined);
  const [users, setUsers] = useState<DashboardUser[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [allBranchNames, setAllBranchNames] = useState<string[]>(["All Branches"]);

  // 1. Fetch all unique branches for the dropdown
  useEffect(() => {
    const fetchBranches = async () => {
      const querySnapshot = await getDocs(collection(db, "branchs"));
      const names = querySnapshot.docs.map(doc => doc.id);
      setAllBranchNames(["All Branches", ...names]);
    };
    fetchBranches();
  }, []);

  // 2. Real-time listener for Users and their Tracking data
  useEffect(() => {
    const usersRef = collection(db, "users");
    let q = query(usersRef);

    if (selectedBranch !== "All Branches") {
      q = query(usersRef, where("branch", "==", selectedBranch));
    }

    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const usersList: DashboardUser[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as DashboardUser[];

      const today = new Date().toISOString().split('T')[0];
      const mergedDataMap: Record<string, DashboardUser> = {};

      // Initialize merged data with user profiles
      usersList.forEach(user => {
        mergedDataMap[user.id] = { ...user };
      });

      // For each user, listen to today's dailyRecord sub-collection
      const trackingUnsubscribes: (() => void)[] = [];

      usersList.forEach(user => {
        const dailyRecordRef = collection(db, `tracking/${user.id}/dailyRecords`);
        const qDaily = query(collection(db, `tracking/${user.id}/dailyRecords`));
        // Note: Ideally we target the specific doc ID (today), but listening to the collection
        // ensures we catch updates to the 'locations' array in the current day's document.

        const unsub = onSnapshot(dailyRecordRef, (snapshot) => {
          const todayDoc = snapshot.docs.find(doc => doc.id === today);
          if (todayDoc) {
            const data = todayDoc.data();
            const locations = data.locations || [];
            const lastLocation = locations.length > 0 ? locations[locations.length - 1] : null;
            
            mergedDataMap[user.id] = {
              ...mergedDataMap[user.id],
              lat: lastLocation?.lat ?? mergedDataMap[user.id].lat,
              lng: lastLocation?.lng ?? mergedDataMap[user.id].lng,
              startLocation: data.startLocation,
              endLocation: data.endLocation,
              startKm: data.startKm,
              endKm: data.endKm,
              isTracking: data.isTracking ?? mergedDataMap[user.id].isTracking,
              isBreak: data.isBreak ?? mergedDataMap[user.id].isBreak,
              lastRecordDate: today
            };
            // Trigger state update with the updated map
            setUsers(Object.values(mergedDataMap));
          }
        });
        trackingUnsubscribes.push(unsub);
      });

      setUsers(Object.values(mergedDataMap));

      return () => {
        trackingUnsubscribes.forEach(unsub => unsub());
      };
    });

    return () => unsubscribeUsers();
  }, [selectedBranch]);

  // 3. Fetch Customer count
  useEffect(() => {
    const fetchCustomerCount = async () => {
      const querySnapshot = await getDocs(collection(db, "customers"));
      setCustomerCount(querySnapshot.size);
    };
    fetchCustomerCount();
  }, []);

  // 4. Auto-center map on first user with location
  useEffect(() => {
    if (users.length > 0 && !mapCenter) {
      const firstWithLocation = users.find(u => typeof u.lat === 'number' && typeof u.lng === 'number');
      if (firstWithLocation) {
        setMapCenter([firstWithLocation.lat as number, firstWithLocation.lng as number]);
      }
    }
  }, [users, mapCenter]);

  const activeTracking = users.filter(u => u.isTracking);
  const offlineUsers = users.filter(u => !u.isTracking);

  const stats = [
    { name: "Total Employees", value: users.length.toString(), icon: Users, change: "Live", trend: "neutral" },
    { name: "Active Now", value: activeTracking.length.toString(), icon: Navigation, change: "Live", trend: "up" },
    { name: "Offline Now", value: offlineUsers.length.toString(), icon: MapPin, change: "Live", trend: "neutral" },
    { name: "Total Customers", value: customerCount.toString(), icon: TrendingUp, change: "Updated", trend: "up" },
  ];

  const mapVehicles = users
    .filter(u => typeof u.lat === 'number' && typeof u.lng === 'number')
    .map(u => ({
      id: u.id,
      name: u.displayName || "Unknown",
      avatar: u.profileImage || "https://i.pravatar.cc/150",
      position: [u.lat, u.lng] as [number, number],
      status: u.isTracking ? (u.isBreak ? "Break" : "Active") : "Offline",
      branch: u.branch || "General"
    }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Dashboard Overview</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">Welcome back. Here&apos;s what&apos;s happening with your fleet today.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400">
                  <Icon size={24} />
                </div>
                <span className={`text-xs font-medium ${stat.trend === "up" ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-500"}`}>
                  {stat.change}
                </span>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{stat.name}</p>
                <p className="text-2xl font-bold text-zinc-900 dark:text-white">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-[600px] relative overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-100 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <MapWrapper center={mapCenter} vehicles={mapVehicles} />
          <div className="absolute top-6 left-6 flex gap-2 z-[400]">
            <div className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-bold text-emerald-600 shadow-sm backdrop-blur dark:bg-zinc-800/90 dark:text-emerald-400">• LIVE</div>
            <div className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur dark:bg-zinc-800/90 dark:text-zinc-400">Query Mode: {selectedBranch}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 flex flex-col h-[600px]">
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Tracking Sessions</h3>
              <div className="flex gap-1">
                <div className="px-2 py-1 rounded-md bg-emerald-50 text-[10px] font-bold text-emerald-600 dark:bg-emerald-900/20">{activeTracking.length} Active</div>
              </div>
            </div>

            <div className="relative">
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full appearance-none rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-700 outline-none transition-all hover:bg-zinc-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/50"
              >
                {allBranchNames.map(branch => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400">
                <MoreHorizontal size={16} className="rotate-90" />
              </div>
            </div>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {users.map((u) => (
              <div
                key={u.id}
                onClick={() => {
                  if (typeof u.lat === 'number' && typeof u.lng === 'number') {
                    setMapCenter([u.lat, u.lng]);
                  }
                }}
                className={`group flex items-center justify-between rounded-2xl border border-zinc-50 p-4 transition-all hover:bg-zinc-50 dark:border-zinc-900 dark:hover:bg-zinc-900/50 cursor-pointer active:scale-[0.98] ${u.isTracking ? "border-l-4 border-l-emerald-500" : "opacity-60"}`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full border-2 border-zinc-100 dark:border-zinc-800 overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                    <img src={u.profileImage || "https://i.pravatar.cc/150"} alt={u.displayName} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white uppercase">{u.displayName}</p>
                    <p className={`text-[10px] font-bold ${u.isTracking ? "text-emerald-600" : "text-zinc-400"}`}>
                      {u.branch} • {u.isTracking ? (u.isBreak ? "ON BREAK" : "TRACKING") : "OFFLINE"}
                    </p>
                  </div>
                </div>
                <div className="text-[10px] font-medium text-zinc-400">{u.lastRecordDate}</div>
              </div>
            ))}
            {users.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users size={40} className="text-zinc-200 dark:text-zinc-800 mb-4" />
                <p className="text-sm text-zinc-500">No records found for this branch</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
