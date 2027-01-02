import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "../layouts/AdminLayout";
import { adminAPI } from "../api/client";
import { User } from "../types";
import { Modal } from "../components/Modal";
import { extractApiError, formatDate } from "../utils/format";
import {
  UserPlus,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Search,
  Mail,
  Phone,
  ArrowRight,
  Edit2,
  Building2,
  MapPin,
} from "lucide-react";

type AuthorityOfficer = User & {
  assignedCount: number;
  pendingCount: number;
  inProgressCount: number;
  resolvedCount: number;
};

export const AuthorityManagementPage: React.FC = () => {
  const [authorities, setAuthorities] = useState<AuthorityOfficer[]>([]);
  const [promotableUsers, setPromotableUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create Officer Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Promote Existing User Modal
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [promoteUserId, setPromoteUserId] = useState("");
  const [promoteName, setPromoteName] = useState("");
  const [promotePhone, setPromotePhone] = useState("");
  const [promoteDepartment, setPromoteDepartment] = useState("");
  const [promoteServiceArea, setPromoteServiceArea] = useState("");
  const [isPromoting, setIsPromoting] = useState(false);

  // Edit Officer Modal
  const [editingOfficer, setEditingOfficer] = useState<AuthorityOfficer | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDepartment, setEditDepartment] = useState("");
  const [editServiceArea, setEditServiceArea] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    loadAuthorities();
  }, []);

  const loadAuthorities = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [authRes, usersRes] = await Promise.all([
        adminAPI.getAuthorities(),
        adminAPI.getAllUsers(),
      ]);
      setAuthorities(authRes.data);
      setPromotableUsers(usersRes.data.filter((u) => u.role === "CITIZEN"));
    } catch (err) {
      setError(extractApiError(err, "Failed to load authority officers."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (officer: AuthorityOfficer) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await adminAPI.toggleUserStatus(officer.id);
      setSuccessMsg(res.message || `Officer ${officer.name} status updated.`);
      loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, "Failed to update officer status."));
    }
  };

  const handleCreateOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (!password || password.length < 8) {
      setError("A password of at least 8 characters is required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await adminAPI.createAuthority({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department: department.trim(),
        serviceArea: serviceArea.trim(),
        password,
      });
      setSuccessMsg(res.message || `Officer "${name}" registered successfully.`);
      setCreateModalOpen(false);
      setName("");
      setEmail("");
      setPhone("");
      setDepartment("");
      setServiceArea("");
      setPassword("");
      loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, "Failed to register authority officer."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPromoteModal = () => {
    setError(null);
    setSuccessMsg(null);
    const first = promotableUsers[0];
    setPromoteUserId(first?.id || "");
    setPromoteName(first?.name || "");
    setPromotePhone(first?.phone || "");
    setPromoteDepartment("");
    setPromoteServiceArea("");
    setPromoteModalOpen(true);
  };

  const handleSelectPromoteUser = (uid: string) => {
    setPromoteUserId(uid);
    const target = promotableUsers.find((u) => u.id === uid);
    if (target) {
      setPromoteName(target.name || "");
      setPromotePhone(target.phone || "");
      setPromoteDepartment(target.department || "");
      setPromoteServiceArea(target.serviceArea || "");
    }
  };

  const handlePromoteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteUserId || !promoteName.trim()) {
      setError("Please select a user and provide an authority name.");
      return;
    }

    setIsPromoting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await adminAPI.promoteToAuthority(promoteUserId, {
        name: promoteName.trim(),
        phone: promotePhone.trim(),
        department: promoteDepartment.trim(),
        serviceArea: promoteServiceArea.trim(),
      });
      setSuccessMsg(res.message || "User promoted to AUTHORITY.");
      setPromoteModalOpen(false);
      loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, "Failed to promote user to authority."));
    } finally {
      setIsPromoting(false);
    }
  };

  const openEditModal = (officer: AuthorityOfficer) => {
    setEditingOfficer(officer);
    setEditName(officer.name || "");
    setEditPhone(officer.phone || "");
    setEditDepartment(officer.department || "");
    setEditServiceArea(officer.serviceArea || "");
    setError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOfficer || !editName.trim()) return;
    setIsSavingEdit(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await adminAPI.updateAuthority(editingOfficer.id, {
        name: editName.trim(),
        phone: editPhone.trim(),
        department: editDepartment.trim(),
        serviceArea: editServiceArea.trim(),
      });
      setSuccessMsg(res.message || "Authority details updated.");
      setEditingOfficer(null);
      loadAuthorities();
    } catch (err) {
      setError(extractApiError(err, "Failed to update authority officer."));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const filtered = authorities.filter((a) => {
    const q = searchQuery.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      (a.department || "").toLowerCase().includes(q) ||
      (a.serviceArea || "").toLowerCase().includes(q) ||
      (a.phone || "").toLowerCase().includes(q)
    );
  });

  const totalAssignedAcross = authorities.reduce((sum, a) => sum + (a.assignedCount || 0), 0);
  const totalActiveOfficers = authorities.filter((a) => a.enabled).length;

  return (
    <AdminLayout
      title="Authority Officers"
      breadcrumb="Admin Console / Authorities"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="btn-promote-authority"
            onClick={openPromoteModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#579BFF]/35 bg-[#579BFF]/15 hover:bg-[#579BFF]/25 text-[#8DBDFF] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            <UserCheck size={15} />
            <span>Promote User</span>
          </button>
          <button
            type="button"
            id="btn-add-authority"
            onClick={() => {
              setError(null);
              setCreateModalOpen(true);
            }}
            className="btn-brand flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <UserPlus size={15} />
            <span>Add Officer</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card surface-card-hover p-5 space-y-1">
            <span className="text-xs font-semibold text-[#AAB5C8]">Total Officers</span>
            <p className="text-2xl font-bold text-[#F8FAFC] tabular-nums">{authorities.length}</p>
            <span className="text-[11px] text-[#AAB5C8]/80">Assigned AUTHORITY role</span>
          </div>
          <div className="surface-card surface-card-hover p-5 space-y-1">
            <span className="text-xs font-semibold text-[#AAB5C8]">Active On Duty</span>
            <p className="text-2xl font-bold text-[#4ADE80] tabular-nums">{totalActiveOfficers}</p>
            <span className="text-[11px] text-[#AAB5C8]/80">Eligible for dispatch</span>
          </div>
          <div className="surface-card surface-card-hover p-5 space-y-1">
            <span className="text-xs font-semibold text-[#AAB5C8]">Assigned Tasks</span>
            <p className="text-2xl font-bold text-[#67E8D6] tabular-nums">{totalAssignedAcross}</p>
            <span className="text-[11px] text-[#AAB5C8]/80">Total workload</span>
          </div>
          <div className="surface-card surface-card-hover p-5 space-y-1">
            <span className="text-xs font-semibold text-[#AAB5C8]">Completed</span>
            <p className="text-2xl font-bold text-[#A59BFF] tabular-nums">
              {authorities.reduce((sum, a) => sum + (a.resolvedCount || 0), 0)}
            </p>
            <span className="text-[11px] text-[#AAB5C8]/80">Verified resolved</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3.5 text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-center gap-2 p-3.5 text-xs text-[#86EFAC] bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-xl"
          >
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Search toolbar */}
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-[#AAB5C8]/70" />
            <input
              type="text"
              id="input-search-authorities"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, department, area..."
              className="input-midnight w-full pl-9 pr-3 py-2 text-xs rounded-xl"
            />
          </div>
          <span className="text-xs text-[#AAB5C8] font-medium">
            Showing {filtered.length} of {authorities.length} officers
          </span>
        </div>

        {/* Table */}
        <div className="surface-card overflow-hidden">
          {isLoading ? (
            <div className="py-16 text-center text-[#AAB5C8] text-xs">Loading authority officers...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-[#AAB5C8] text-xs space-y-2">
              <p>No authority officers found matching your search.</p>
              {authorities.length === 0 && promotableUsers.length > 0 && (
                <button
                  type="button"
                  onClick={openPromoteModal}
                  className="text-[#8DBDFF] font-semibold hover:text-[#67E8D6] transition-colors cursor-pointer"
                >
                  Promote an existing citizen account to Authority
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B1326] text-[11px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                    <th className="py-3 px-5">Officer, Department & Area</th>
                    <th className="py-3 px-5">Contact</th>
                    <th className="py-3 px-5">Registered</th>
                    <th className="py-3 px-4 text-center">Assigned</th>
                    <th className="py-3 px-4 text-center">In Progress</th>
                    <th className="py-3 px-4 text-center">Resolved</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {filtered.map((officer) => (
                    <tr key={officer.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gradient-brand text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                            {officer.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="space-y-0.5">
                            <p className="font-bold text-[#F8FAFC]">{officer.name}</p>
                            <p className="text-[11px] text-[#AAB5C8] flex items-center gap-1">
                              <Building2 size={11} className="text-[#AAB5C8]/70 shrink-0" />
                              <span>{officer.department || "General Operations"}</span>
                            </p>
                            <p className="text-[11px] text-[#AAB5C8] flex items-center gap-1">
                              <MapPin size={11} className="text-[#AAB5C8]/70 shrink-0" />
                              <span>{officer.serviceArea || "All municipal zones"}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-[#AAB5C8] whitespace-nowrap">
                        <div className="space-y-0.5">
                          <p className="font-mono text-[11px] text-[#F8FAFC] flex items-center gap-1.5">
                            <Mail size={12} className="text-[#AAB5C8]/70" />
                            <span>{officer.email}</span>
                          </p>
                          {officer.phone && (
                            <p className="font-mono text-[11px] text-[#AAB5C8] flex items-center gap-1.5">
                              <Phone size={12} className="text-[#AAB5C8]/70" />
                              <span>{officer.phone}</span>
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-[11px] font-mono text-[#AAB5C8] whitespace-nowrap">
                        {formatDate(officer.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap font-bold text-[#67E8D6] tabular-nums">
                        {officer.assignedCount}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap font-bold text-[#FDBA74] tabular-nums">
                        {officer.inProgressCount}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap font-bold text-[#86EFAC] tabular-nums">
                        {officer.resolvedCount}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(officer)}
                          title={officer.enabled ? "Click to deactivate officer" : "Click to activate officer"}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                            officer.enabled
                              ? "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/35 hover:bg-[#22C55E]/25"
                              : "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35 hover:bg-[#EF4444]/25"
                          }`}
                        >
                          {officer.enabled ? (
                            <>
                              <CheckCircle2 size={12} /> Active
                            </>
                          ) : (
                            <>
                              <XCircle size={12} /> Inactive
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(officer)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                          title="Edit officer details"
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>
                        <Link
                          to={`/admin/issues?search=${encodeURIComponent(officer.name)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] px-2 py-1 transition-colors"
                        >
                          <span>Issues</span>
                          <ArrowRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Authority Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Register Authority Officer"
        subtitle="Creates a Firebase Auth account and Firestore AUTHORITY role marker without signing you out"
        maxWidth="md"
      >
        <form onSubmit={handleCreateOfficer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Authority Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Marcus Vance"
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Department *
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Roads & Drainage"
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Service Area *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                placeholder="e.g. North Zone / Ward 4"
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Official Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="officer@municipality.gov"
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-555-0199"
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Initial Password (8+ characters) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
            <p className="text-[11px] text-[#AAB5C8]/80 mt-1">
              A verification email is sent automatically. The officer must verify their email before making updates.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-brand flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
              <span>Register Officer</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Promote Existing User to Authority Modal */}
      <Modal
        isOpen={promoteModalOpen}
        onClose={() => setPromoteModalOpen(false)}
        title="Promote Existing User to Authority"
        subtitle="Select a registered citizen account and assign their department and service area"
        maxWidth="md"
      >
        {promotableUsers.length === 0 ? (
          <div className="py-6 text-center space-y-3 text-xs text-[#AAB5C8]">
            <p>There are no existing Citizen accounts available to promote right now.</p>
            <button
              type="button"
              onClick={() => {
                setPromoteModalOpen(false);
                setCreateModalOpen(true);
              }}
              className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold cursor-pointer"
            >
              <UserPlus size={14} />
              <span>Register New Officer Instead</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handlePromoteUser} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Select Citizen Account *
              </label>
              <select
                required
                value={promoteUserId}
                onChange={(e) => handleSelectPromoteUser(e.target.value)}
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              >
                {promotableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email}){u.isActive ? "" : " [Inactive]"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Authority Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={promoteName}
                onChange={(e) => setPromoteName(e.target.value)}
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={promoteDepartment}
                  onChange={(e) => setPromoteDepartment(e.target.value)}
                  placeholder="e.g. Water Supply & Sewage"
                  className="input-midnight w-full text-xs rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                  Service Area *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={promoteServiceArea}
                  onChange={(e) => setPromoteServiceArea(e.target.value)}
                  placeholder="e.g. Central District / Wards 1–3"
                  className="input-midnight w-full text-xs rounded-xl px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Contact Phone
              </label>
              <input
                type="tel"
                value={promotePhone}
                onChange={(e) => setPromotePhone(e.target.value)}
                placeholder="+1-555-0142"
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
            <p className="text-[11px] text-[#AAB5C8] bg-[#0B1326] border border-white/10 rounded-xl p-3">
              Promoting updates the user&apos;s Firestore role to <strong className="text-[#F8FAFC]">AUTHORITY</strong> and creates their trusted <code className="text-[#67E8D6]">authorities/{'{uid}'}</code> marker atomically.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setPromoteModalOpen(false)}
                disabled={isPromoting}
                className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPromoting}
                className="btn-brand flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isPromoting ? <Loader2 size={14} className="animate-spin" /> : <UserCheck size={14} />}
                <span>Promote to Authority</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Authority Modal */}
      <Modal
        isOpen={!!editingOfficer}
        onClose={() => setEditingOfficer(null)}
        title="Edit Authority Officer"
        subtitle={editingOfficer?.email}
        maxWidth="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Authority Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Department
              </label>
              <input
                type="text"
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
                placeholder="e.g. Street Lighting & Electrical"
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
                Service Area
              </label>
              <input
                type="text"
                maxLength={120}
                value={editServiceArea}
                onChange={(e) => setEditServiceArea(e.target.value)}
                placeholder="e.g. East Zone / Ward 7"
                className="input-midnight w-full text-xs rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="input-midnight w-full text-xs rounded-xl px-3 py-2"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setEditingOfficer(null)}
              disabled={isSavingEdit}
              className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingEdit}
              className="btn-brand flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
            >
              {isSavingEdit ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
};
