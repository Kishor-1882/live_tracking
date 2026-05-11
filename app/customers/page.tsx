"use client";

import { useState, useEffect } from "react";
import { 
  Search, Plus, MoreVertical, Phone, Mail, MapPin, X, 
  ChevronDown, SlidersHorizontal, FileUp, Bell, User,
  Building2, Trash2, Edit, Save, Loader2, Upload
} from "lucide-react";
import { db, storage } from "../../lib/firebase";
import { 
  collection, onSnapshot, addDoc, updateDoc, deleteDoc, 
  doc, serverTimestamp, query, orderBy 
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import LocationPickerWrapper from "../components/LocationPickerWrapper";

// --- Types ---
interface Customer {
  id: string;
  name: string;
  contact: string;
  branch: string;
  createdAt: any;
  location: {
    address: string;
    name: string;
    lat: number;
    lng: number;
  };
}

interface Admin {
  id: string;
  displayName: string;
  emailId: string;
  phno: string;
  password?: string;
  address: string;
  profileUrl: string;
  createdAt: any;
}

interface Branch {
  id: string;
  name: string;
}

export default function CustomerAdminPage() {
  const [activeTab, setActiveTab] = useState<'customer' | 'admin'>('customer');
  const [searchQuery, setSearchQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  // Sidebar States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sidebarType, setSidebarType] = useState<'customer' | 'admin'>('customer');

  // Delete Modal States
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; type: 'customer' | 'admin'; id: string; name: string }>({
    isOpen: false,
    type: 'customer',
    id: '',
    name: ''
  });

  // Form States
  const [customerForm, setCustomerForm] = useState({
    name: "",
    contact: "",
    branch: "",
    address: "",
    locationName: "",
    lat: 0,
    lng: 0
  });

  const [adminForm, setAdminForm] = useState({
    displayName: "",
    emailId: "",
    phno: "",
    password: "",
    address: "",
    profileUrl: ""
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // --- Fetch Data ---
  useEffect(() => {
    const unsubCustomers = onSnapshot(collection(db, "customers"), (snapshot) => {
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
    });

    const unsubAdmins = onSnapshot(collection(db, "admins"), (snapshot) => {
      setAdmins(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Admin)));
    });

    const unsubBranches = onSnapshot(collection(db, "branchs"), (snapshot) => {
      setBranches(snapshot.docs.map(doc => ({ id: doc.id, name: doc.id } as Branch)));
    });

    setLoading(false);
    return () => {
      unsubCustomers();
      unsubAdmins();
      unsubBranches();
    };
  }, []);

  // --- Actions ---
  const handleOpenSidebar = (type: 'customer' | 'admin', data?: any) => {
    setSidebarType(type);
    if (data) {
      setEditingId(data.id);
      if (type === 'customer') {
        setCustomerForm({
          name: data.name,
          contact: data.contact,
          branch: data.branch,
          address: data.location.address,
          locationName: data.location.name,
          lat: data.location.lat,
          lng: data.location.lng
        });
      } else {
        setAdminForm({
          displayName: data.displayName,
          emailId: data.emailId,
          phno: data.phno,
          password: "", // Don't show password
          address: data.address,
          profileUrl: data.profileUrl
        });
      }
    } else {
      setEditingId(null);
      setCustomerForm({ name: "", contact: "", branch: "", address: "", locationName: "", lat: 0, lng: 0 });
      setAdminForm({ displayName: "", emailId: "", phno: "", password: "", address: "", profileUrl: "" });
      setImageFile(null);
    }
    setIsSidebarOpen(true);
  };

  const handleSaveCustomer = async () => {
    try {
      const data: any = {
        name: customerForm.name,
        contact: customerForm.contact,
        branch: customerForm.branch,
        location: {
          address: customerForm.address,
          name: customerForm.locationName,
          lat: Number(customerForm.lat),
          lng: Number(customerForm.lng)
        }
      };

      if (!editingId) {
        data.createdAt = serverTimestamp();
      }

      if (editingId) {
        await updateDoc(doc(db, "customers", editingId), data);
      } else {
        await addDoc(collection(db, "customers"), data);
      }
      setIsSidebarOpen(false);
    } catch (err) {
      console.error("Error saving customer:", err);
    }
  };

  const handleSaveAdmin = async () => {
    try {
      setUploading(true);
      let profileUrl = adminForm.profileUrl;

      if (imageFile) {
        const imageRef = ref(storage, `admins/${Date.now()}_${imageFile.name}`);
        await uploadBytes(imageRef, imageFile);
        profileUrl = await getDownloadURL(imageRef);
      }

      const data: any = {
        displayName: adminForm.displayName,
        emailId: adminForm.emailId,
        phno: adminForm.phno,
        address: adminForm.address,
        profileUrl,
      };
      
      if (!editingId) {
        data.createdAt = serverTimestamp();
      }
      
      if (adminForm.password) data.password = adminForm.password;

      if (editingId) {
        await updateDoc(doc(db, "admins", editingId), data);
      } else {
        await addDoc(collection(db, "admins"), data);
      }
      setUploading(false);
      setIsSidebarOpen(false);
    } catch (err) {
      console.error("Error saving admin:", err);
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (deleteModal.id) {
      await deleteDoc(doc(db, deleteModal.type === 'customer' ? "customers" : "admins", deleteModal.id));
      setDeleteModal({ ...deleteModal, isOpen: false });
    }
  };

  // Filtered Data
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.contact.includes(searchQuery)
  );
  const filteredAdmins = admins.filter(a => 
    a.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.phno.includes(searchQuery)
  );

  return (
    <div className="relative min-h-screen">
      <div className={`space-y-6 transition-all duration-300 ${isSidebarOpen ? 'pr-[400px]' : ''}`}>
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-12">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-[300px] rounded-full border-none bg-zinc-100 dark:bg-zinc-900 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-white"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500 hover:text-zinc-800 transition-colors">
              <Bell size={20} />
            </button>
            <div className="h-10 w-10 rounded-full bg-sky-200 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 font-bold border border-sky-300 dark:border-sky-800">
              <User size={20} />
            </div>
          </div>
        </div>

        {/* Title Area */}
        <div className="flex items-center justify-between mt-8">
          <div>
            <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <span 
                onClick={() => setActiveTab('customer')}
                className={`cursor-pointer transition-colors ${activeTab === 'customer' ? 'text-zinc-900 dark:text-white' : 'text-zinc-400 dark:text-zinc-600 hover:text-zinc-600'}`}
              >
                Customer
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
              <span 
                onClick={() => setActiveTab('admin')}
                className={`cursor-pointer transition-colors ${activeTab === 'admin' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400 dark:text-zinc-600 hover:text-zinc-600'}`}
              >
                Admin
              </span>
            </div>
            <p className="text-sm text-zinc-500 mt-1">Effortless Sales Team Tracking and Performance Insights</p>
          </div>
          <button 
            onClick={() => handleOpenSidebar(activeTab)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 active:scale-95 dark:shadow-none"
          >
            <Plus size={18} />
            Add {activeTab === 'customer' ? 'Customer' : 'Admin'}
          </button>
        </div>

        {/* Table Container */}
        <div className="rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950 overflow-hidden mt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[11px] uppercase tracking-widest font-bold text-zinc-400 bg-zinc-50/30 dark:bg-zinc-900/20 border-b border-zinc-100 dark:border-zinc-800">
                  <th className="px-6 py-4 w-16">S.No</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Location/Address</th>
                  {activeTab === 'admin' && <th className="px-6 py-4">EmailId</th>}
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50 dark:divide-zinc-900">
                {(activeTab === 'customer' ? filteredCustomers : filteredAdmins).map((row: any, idx) => (
                  <tr key={row.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors group">
                    <td className="px-6 py-5 text-sm text-zinc-500 font-medium">{idx + 1}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        {activeTab === 'admin' && (
                          <img src={row.profileUrl || "https://i.pravatar.cc/150"} className="h-8 w-8 rounded-full object-cover border border-zinc-100" />
                        )}
                        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{row.name || row.displayName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Phone size={12} className="text-emerald-500" />
                          {row.contact || row.phno}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Mail size={12} className="text-rose-400" />
                          {row.emailId || row.contact || row.phno}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <MapPin size={14} className="text-sky-500" />
                        {activeTab === 'customer' ? row.location?.address : row.address}
                      </div>
                    </td>
                    {activeTab === 'admin' && (
                      <td className="px-6 py-5 text-sm text-zinc-500">{row.emailId}</td>
                    )}
                    <td className="px-6 py-5 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleOpenSidebar(activeTab, row)}
                          className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => setDeleteModal({ 
                            isOpen: true, 
                            type: activeTab, 
                            id: row.id, 
                            name: row.name || row.displayName 
                          })}
                          className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* --- Sidebar (Drawer) --- */}
      <div className={`fixed inset-y-0 right-0 z-50 w-[400px] bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
            <div>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                {editingId ? 'Edit' : 'New'} {sidebarType === 'customer' ? 'Customer' : 'Admin'}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">Fill in the details below</p>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-white dark:hover:bg-zinc-800 rounded-xl transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
            {sidebarType === 'customer' ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Customer Name</label>
                  <input 
                    type="text" 
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Contact Number</label>
                  <input 
                    type="text" 
                    value={customerForm.contact}
                    onChange={(e) => setCustomerForm({...customerForm, contact: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Select Branch</label>
                  <div className="relative">
                    <select 
                      value={customerForm.branch}
                      onChange={(e) => setCustomerForm({...customerForm, branch: e.target.value})}
                      className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none appearance-none focus:border-indigo-500 transition-colors"
                    >
                      <option value="">Select Branch</option>
                      {branches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                    </select>
                    <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Location Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Office, Home"
                    value={customerForm.locationName}
                    onChange={(e) => setCustomerForm({...customerForm, locationName: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Address</label>
                  <textarea 
                    value={customerForm.address}
                    onChange={(e) => setCustomerForm({...customerForm, address: e.target.value})}
                    placeholder="Physical address"
                    className="w-full h-20 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-sm outline-none focus:border-indigo-500 transition-colors resize-none" 
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Pin Location on Map</label>
                    <div className="flex gap-2 text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                      <span>Lat: {customerForm.lat.toFixed(4)}</span>
                      <span>Lng: {customerForm.lng.toFixed(4)}</span>
                    </div>
                  </div>
                  <LocationPickerWrapper 
                    initialLat={customerForm.lat}
                    initialLng={customerForm.lng}
                    onLocationSelect={(lat, lng) => setCustomerForm({...customerForm, lat, lng})}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Image Upload */}
                <div className="flex flex-col items-center gap-4">
                  <div className="relative h-24 w-24 group">
                    <div className="h-full w-full rounded-full border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center overflow-hidden">
                      {imageFile ? (
                        <img src={URL.createObjectURL(imageFile)} className="h-full w-full object-cover" />
                      ) : adminForm.profileUrl ? (
                        <img src={adminForm.profileUrl} className="h-full w-full object-cover" />
                      ) : (
                        <Upload size={24} className="text-zinc-400" />
                      )}
                    </div>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="absolute inset-0 opacity-0 cursor-pointer" 
                    />
                  </div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase">Profile Picture</p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Admin Name</label>
                  <input 
                    type="text" 
                    value={adminForm.displayName}
                    onChange={(e) => setAdminForm({...adminForm, displayName: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Contact Number</label>
                  <input 
                    type="text" 
                    value={adminForm.phno}
                    onChange={(e) => setAdminForm({...adminForm, phno: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Email ID</label>
                  <input 
                    type="email" 
                    value={adminForm.emailId}
                    onChange={(e) => setAdminForm({...adminForm, emailId: e.target.value})}
                    className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>
                {!editingId && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Password</label>
                    <input 
                      type="password" 
                      value={adminForm.password}
                      onChange={(e) => setAdminForm({...adminForm, password: e.target.value})}
                      className="w-full h-12 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 text-sm outline-none focus:border-indigo-500 transition-colors" 
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Address</label>
                  <textarea 
                    value={adminForm.address}
                    onChange={(e) => setAdminForm({...adminForm, address: e.target.value})}
                    className="w-full h-24 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-sm outline-none focus:border-indigo-500 transition-colors resize-none" 
                  />
                </div>
              </div>
            )}
          </div>

          <div className="p-6 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex gap-4">
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="flex-1 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-bold text-sm hover:bg-zinc-50 transition-all active:scale-95"
            >
              Cancel
            </button>
            <button 
              onClick={sidebarType === 'customer' ? handleSaveCustomer : handleSaveAdmin}
              disabled={uploading}
              className="flex-1 h-12 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition-all active:scale-95 shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2"
            >
              {uploading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {editingId ? 'Update' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* --- Delete Confirmation Modal --- */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-[32px] bg-white dark:bg-zinc-950 shadow-2xl border border-white dark:border-zinc-800 overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 text-center space-y-6">
              <div className="mx-auto h-20 w-20 rounded-full bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center text-rose-500 animate-bounce">
                <Trash2 size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Confirm Delete</h3>
                <p className="text-sm text-zinc-500 text-balance leading-relaxed">
                  Are you sure you want to remove <span className="font-bold text-zinc-900 dark:text-white uppercase">"{deleteModal.name}"</span>? This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-4 pt-2">
                <button 
                  onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                  className="flex-1 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 font-bold text-sm hover:bg-zinc-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 h-12 rounded-2xl bg-rose-500 text-white font-bold text-sm hover:bg-rose-600 transition-all active:scale-95 shadow-lg shadow-rose-100 dark:shadow-none"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-zinc-900/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}
