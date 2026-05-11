"use client";

import { MoreVertical, Users, Search, Filter, Plus, X, Upload, Check, Building2, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { db } from "../../lib/firebase";
import { collection, onSnapshot, query, where, doc, deleteDoc, updateDoc, setDoc, getDoc, increment, getDocs, writeBatch } from "firebase/firestore";

interface DashboardUser {
  id: string;
  displayName?: string;
  branch?: string;
  profileImage?: string;
  role?: string;
  phoneNumber?: string;
  email?: string;
  contact?: string; // Fallback
}

export default function BranchPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [employees, setEmployees] = useState<DashboardUser[]>([]);
  const [viewingBranch, setViewingBranch] = useState<string | null>(null);
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);
  const [isEditBranchOpen, setIsEditBranchOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleteEmployeeModalOpen, setIsDeleteEmployeeModalOpen] = useState(false);
  const [selectedBranchName, setSelectedBranchName] = useState<string | null>(null);
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  // 1. Fetch Branches
  useEffect(() => {
    const unsubBranches = onSnapshot(collection(db, "branchs"), (snapshot) => {
      const branchList = snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.id,
        ...doc.data()
      }));
      console.log(branchList, "branches");
      setBranches(branchList);
      if (branchList.length > 0 && !viewingBranch) {
        setViewingBranch(branchList[0].name);
      }
    });
    return () => unsubBranches();
  }, [viewingBranch]);

  // 2. Fetch Employees for selected branch
  useEffect(() => {
    if (!viewingBranch) return;
    const q = query(collection(db, "users"), where("branch", "==", viewingBranch));
    const unsubEmployees = onSnapshot(q, (snapshot) => {
      const empList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as DashboardUser[];
      setEmployees(empList);
    });
    return () => unsubEmployees();
  }, [viewingBranch]);

  const filteredEmployees = employees.filter(emp =>
    emp.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex gap-8 h-[calc(100vh-140px)] overflow-hidden">
      {/* Branch Sidebar */}
      <div className="w-72 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Branches</h2>
          <button
            onClick={() => setIsAddBranchOpen(true)}
            className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
          {branches.map((branch) => (
            <div
              key={branch.id}
              onClick={() => setViewingBranch(branch.name)}
              className={`group flex items-center justify-between rounded-2xl border p-4 cursor-pointer transition-all ${viewingBranch === branch.name
                ? "border-indigo-100 bg-indigo-50/50 dark:border-indigo-900/30 dark:bg-indigo-900/10"
                : "border-zinc-50 bg-white hover:bg-zinc-50 dark:border-zinc-900 dark:bg-zinc-950 dark:hover:bg-zinc-900/50"
                }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${viewingBranch === branch.name ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-400 dark:bg-zinc-900"
                  }`}>
                  <Building2 size={18} />
                </div>
                <div>
                  <p className={`text-sm font-bold ${viewingBranch === branch.name ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-700 dark:text-zinc-300"}`}>
                    {branch.name}
                  </p>
                  <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
                    {branch.count || 0} Employees
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedBranchName(branch.name);
                    setIsEditBranchOpen(true);
                  }}
                  className="p-1.5 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  title="Edit Branch"
                >
                  <Filter size={14} className="rotate-90" /> {/* Using Filter as a placeholder for edit if no edit icon, but better use 'More' or 'Settings' */}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedBranchName(branch.name);
                    setIsDeleteModalOpen(true);
                  }}
                  className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete Branch"
                >
                  <X size={14} />
                </button>
              </div>
              <ChevronRight size={16} className={`transition-transform ${viewingBranch === branch.name ? "text-indigo-600 translate-x-1" : "text-zinc-300 group-hover:hidden"}`} />
            </div>
          ))}
        </div>
      </div>

      {/* Main Content - Employee Table */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-white uppercase tracking-tight">{viewingBranch} Employees</h1>
            <p className="text-xs text-zinc-500 mt-1">Manage team members and their roles for this branch</p>
          </div>
          <button
            onClick={() => {
              setSelectedEmployee(null);
              setCurrentStep(1);
              setIsAddEmployeeOpen(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 dark:shadow-none"
          >
            <Plus size={18} />
            Add Employee
          </button>
        </div>

        <div className="flex-1 rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-[300px] rounded-xl border-none bg-zinc-50 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 dark:bg-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900 text-[10px] uppercase tracking-widest font-bold text-zinc-400 z-10">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img src={emp.profileImage || "https://i.pravatar.cc/150"} className="h-10 w-10 rounded-full object-cover border border-zinc-100" />
                        <span className="text-sm font-bold text-zinc-900 dark:text-white uppercase">{emp.displayName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 dark:text-zinc-400 font-medium">{emp.role || "Team Member"}</td>
                    <td className="px-6 py-4">
                      <div className="space-y-0.5 text-xs">
                        <p className="font-bold text-zinc-700 dark:text-zinc-300">{emp.phoneNumber || emp.contact}</p>
                        <p className="text-zinc-400">{emp.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedEmployee(emp);
                            setCurrentStep(1);
                            setIsAddEmployeeOpen(true);
                          }}
                          className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit Employee"
                        >
                          <Filter size={18} className="rotate-90" /> {/* Using rotate-90 Filter as 'Edit' icon style placeholder */}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedEmployee(emp);
                            setIsDeleteEmployeeModalOpen(true);
                          }}
                          className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Employee"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-sm text-zinc-500 italic">
                      No employees found for this branch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isAddEmployeeOpen && (
        <AddEmployeeModal
          onClose={() => setIsAddEmployeeOpen(false)}
          currentStep={currentStep}
          setCurrentStep={setCurrentStep}
          employee={selectedEmployee}
          branchName={viewingBranch}
        />
      )}

      {isAddBranchOpen && (
        <AddBranchModal onClose={() => setIsAddBranchOpen(false)} />
      )}

      {isEditBranchOpen && selectedBranchName && (
        <EditBranchModal
          branchName={selectedBranchName}
          onClose={() => setIsEditBranchOpen(false)}
          setViewingBranch={setViewingBranch}
        />
      )}

      {isDeleteModalOpen && selectedBranchName && (
        <DeleteConfirmModal
          branchName={selectedBranchName}
          onClose={() => setIsDeleteModalOpen(false)}
        />
      )}

      {isDeleteEmployeeModalOpen && selectedEmployee && (
        <DeleteEmployeeConfirmModal
          employee={selectedEmployee}
          branchName={viewingBranch}
          onClose={() => setIsDeleteEmployeeModalOpen(false)}
        />
      )}
    </div>
  );
}

function AddBranchModal({ onClose }: { onClose: () => void }) {
  const [branchName, setBranchName] = useState("");

  const handleAdd = async () => {
    if (!branchName) return;
    await setDoc(doc(db, "branchs", branchName), {
      count: 0,
      createdAt: new Date().toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl dark:bg-zinc-950 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">Add Branch</h2>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Branch Name</label>
            <input
              type="text"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="e.g. Chennai"
              className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white font-medium"
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-full bg-zinc-100 py-3 text-sm font-bold text-zinc-600 transition-all hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              className="flex-1 rounded-full bg-indigo-600 py-3 text-sm font-bold text-white transition-all hover:bg-indigo-700 shadow-lg shadow-indigo-100 dark:shadow-none"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditBranchModal({ branchName, onClose, setViewingBranch }: { branchName: string, onClose: () => void, setViewingBranch: (name: string) => void }) {
  const [newName, setNewName] = useState(branchName);

  const handleEdit = async () => {
    if (!newName || newName === branchName) {
      onClose();
      return;
    }

    const { getDocs, writeBatch, query, collection, where } = await import("firebase/firestore");
    const q = query(collection(db, "users"), where("branch", "==", branchName));
    const usersToUpdate = await getDocs(q);

    const batch = writeBatch(db);

    const oldRef = doc(db, "branchs", branchName);
    const newRef = doc(db, "branchs", newName);
    const oldSnap = await getDoc(oldRef);
    const oldData = oldSnap.exists() ? oldSnap.data() : { employeeCount: 0 };

    batch.set(newRef, {
      ...oldData,
      name: newName,
      updatedAt: new Date().toISOString()
    });

    usersToUpdate.forEach((userDoc) => {
      batch.update(userDoc.ref, { branch: newName });
    });

    batch.delete(oldRef);

    await batch.commit();
    setViewingBranch(newName);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl dark:bg-zinc-950 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">Edit Branch</h2>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Branch Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white font-medium"
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-full bg-zinc-100 py-3 text-sm font-bold text-zinc-600 transition-all hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleEdit}
              className="flex-1 rounded-full bg-indigo-600 py-3 text-sm font-bold text-white transition-all hover:bg-indigo-700 shadow-lg shadow-indigo-100 dark:shadow-none"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ branchName, onClose }: { branchName: string, onClose: () => void }) {
  const handleDelete = async () => {
    await deleteDoc(doc(db, "branchs", branchName));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl dark:bg-zinc-950 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/20">
            <X size={32} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Are you sure?</h2>
            <p className="text-sm text-zinc-500 text-balance">
              You are about to delete <span className="font-bold text-zinc-900 dark:text-white uppercase">"{branchName}"</span>.
              This will remove the branch from the system.
            </p>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-full bg-zinc-100 py-3 text-sm font-bold text-zinc-600 transition-all hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 rounded-full bg-rose-500 py-3 text-sm font-bold text-white transition-all hover:bg-rose-600 shadow-lg shadow-rose-100 dark:shadow-none"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeleteEmployeeConfirmModal({ employee, branchName, onClose }: { employee: any, branchName: string | null, onClose: () => void }) {
  const handleDelete = async () => {
    try {
      await deleteDoc(doc(db, "users", employee.id));

      if (branchName) {
        const branchRef = doc(db, "branchs", branchName);
        await updateDoc(branchRef, {
          count: increment(-1)
        });
      }
      onClose();
    } catch (err) {
      console.error("Error deleting employee:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white shadow-2xl dark:bg-zinc-950 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/20">
            <X size={32} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Remove Employee?</h2>
            <p className="text-sm text-zinc-500 text-balance">
              Are you sure you want to remove <span className="font-bold text-zinc-900 dark:text-white uppercase">"{employee.displayName}"</span>?
              This action cannot be undone.
            </p>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={onClose}
              className="flex-1 rounded-full bg-zinc-100 py-3 text-sm font-bold text-zinc-600 transition-all hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 rounded-full bg-rose-500 py-3 text-sm font-bold text-white transition-all hover:bg-rose-600 shadow-lg shadow-rose-100 dark:shadow-none"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddEmployeeModal({ onClose, currentStep, setCurrentStep, employee, branchName }: { onClose: () => void, currentStep: number, setCurrentStep: (s: number) => void, employee?: any, branchName: string | null }) {
  const [formData, setFormData] = useState({
    displayName: employee?.displayName || "",
    email: employee?.email || "",
    phoneNumber: employee?.phoneNumber || employee?.contact || "",
    role: employee?.role || "",
    password: "",
    branch: branchName || ""
  });

  const handleSave = async () => {
    if (!formData.displayName || !formData.email) return;

    try {
      const userRef = employee ? doc(db, "users", employee.id) : doc(collection(db, "users"));
      const userData = {
        ...formData,
        updatedAt: new Date().toISOString(),
        ...(employee ? {} : { createdAt: new Date().toISOString() })
      };

      await setDoc(userRef, userData, { merge: true });

      // Update employee count in branch using atomicity
      if (!employee && branchName) {
        const branchRef = doc(db, "branchs", branchName);
        await updateDoc(branchRef, {
          count: increment(1)
        });
      }

      onClose();
    } catch (err) {
      console.error("Error saving employee:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl dark:bg-zinc-950 overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {employee ? "Edit Employee" : "New Employee"}
          </h2>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto max-h-[80vh]">
          {/* Stepper */}
          <div className="flex items-center justify-between px-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex flex-col items-center gap-2 relative flex-1">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${currentStep === step
                  ? "bg-indigo-600 text-white ring-4 ring-indigo-50 dark:ring-indigo-900/20"
                  : currentStep > step
                    ? "bg-indigo-50 text-indigo-600"
                    : "bg-zinc-100 text-zinc-400"
                  }`}>
                  {currentStep > step ? <Check size={18} /> : step}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${currentStep >= step ? "text-zinc-600" : "text-zinc-400"}`}>
                  {step === 1 ? "Basic Info" : step === 2 ? "Role & Area" : "Credentials"}
                </span>
                {step < 3 && (
                  <div className={`absolute top-5 left-[60%] w-[80%] h-[2px] -z-10 ${currentStep > step ? "bg-indigo-200" : "bg-zinc-100"}`} />
                )}
              </div>
            ))}
          </div>

          <div className="space-y-6">
            {currentStep === 1 && (
              <>
                <div className="flex flex-col gap-2">
                  <div className="flex h-24 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-100 bg-zinc-50/50 transition-colors hover:border-indigo-200 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/30 overflow-hidden relative">
                    {employee?.profileImage ? (
                      <img src={employee.profileImage} className="absolute inset-0 h-full w-full object-cover opacity-20" />
                    ) : null}
                    <Upload size={24} className="text-zinc-400 relative z-10" />
                    <p className="mt-2 text-xs font-medium text-zinc-500 relative z-10">
                      {employee ? "Update photo..." : "Choose a file..."}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Full Name</label>
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Role</label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Branch</label>
                  <input
                    type="text"
                    readOnly
                    value={formData.branch}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-100/50 px-4 py-3 text-sm outline-none dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400 cursor-not-allowed"
                  />
                </div>
              </>
            )}

            {currentStep === 3 && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex gap-4 pt-4">
            <button
              onClick={() => currentStep > 1 ? setCurrentStep(currentStep - 1) : onClose()}
              className={`flex-1 rounded-full py-3 text-sm font-bold transition-all ${currentStep === 1
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
            >
              {currentStep === 1 ? "Cancel" : "Back"}
            </button>
            <button
              onClick={() => currentStep < 3 ? setCurrentStep(currentStep + 1) : handleSave()}
              className="flex-1 rounded-full bg-indigo-600 py-3 text-sm font-bold text-white transition-all hover:bg-indigo-700 shadow-lg shadow-indigo-100 dark:shadow-none"
            >
              {currentStep === 3 ? (employee ? "Update" : "Save") : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
