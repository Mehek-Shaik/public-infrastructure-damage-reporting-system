import React, { useEffect, useState } from "react";
import { adminAPI } from "../api/client";
import { Role, User } from "../types";
import { Modal } from "../components/Modal";
import { AdminLayout } from "../layouts/AdminLayout";
import { extractApiError, formatShortId } from "../utils/format";
import {
  Users,
  UserPlus,
  Shield,
  HardHat,
  User as UserIcon,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Search,
  Eye,
  Calendar,
  Mail,
  Phone,
  Clock,
  ShieldAlert,
} from "lucide-react";

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // User Details Modal
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // New User Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newDepartment, setNewDepartment] = useState("");
  const [newServiceArea, setNewServiceArea] = useState("");
  const [newRole, setNewRole] = useState<Role>("AUTHORITY");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const res = await adminAPI.getAllUsers();
      setUsers(res.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load users"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    setError(null);
    try {
      const res = await adminAPI.toggleUserStatus(user.id);
      setSuccessMsg(res.message || "User status updated");
      loadUsers();
    } catch (err) {
      setError(extractApiError(err, "Failed to toggle user status"));
    }
  };

  const handleRoleChange = async (userId: string, role: Role) => {
    setError(null);
    try {
      const res = await adminAPI.updateUserRole(userId, role);
      setSuccessMsg(res.message || `Role updated to ${role}`);
      loadUsers();
    } catch (err) {
      setError(extractApiError(err, "Failed to update role"));
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setError(null);
    try {
      await adminAPI.createUser({
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        department: newRole === "AUTHORITY" ? newDepartment.trim() : "",
        serviceArea: newRole === "AUTHORITY" ? newServiceArea.trim() : "",
        password: newPassword,
        role: newRole,
      });
      setSuccessMsg(`User "${newName}" created successfully with role ${newRole}.`);
      setCreateModalOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewDepartment("");
      setNewServiceArea("");
      setNewPassword("");
      loadUsers();
    } catch (err) {
      setError(extractApiError(err, "Failed to create user account"));
    } finally {
      setIsCreating(false);
    }
  };

  const filtered = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.phone || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleIcon = (role: Role) => {
    switch (role) {
      case "ADMIN":
        return <Shield size={14} className="text-[#A59BFF]" />;
      case "AUTHORITY":
        return <HardHat size={14} className="text-[#579BFF]" />;
      default:
        return <UserIcon size={14} className="text-[#18C9B0]" />;
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "N/A";
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const activeAdminsCount = users.filter((u) => u.role === "ADMIN" && u.enabled).length;

  return (
    <AdminLayout
      title="User Accounts"
      breadcrumb="Admin Console / Users"
      actions={
        <button
          type="button"
          id="btn-add-user"
          onClick={() => setCreateModalOpen(true)}
          className="btn-brand flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
        >
          <UserPlus size={15} />
          <span>Add Account</span>
        </button>
      }
    >
      <div className="space-y-5">

      {error && (
        <div className="flex items-center gap-2 p-3.5 text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 text-xs text-[#86EFAC] bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-xl">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Safeguard Notice Banner */}
      <div className="flex items-center gap-3 p-3.5 text-xs text-[#C4BDFF] bg-[#6655F5]/12 border border-[#6655F5]/30 rounded-xl">
        <ShieldAlert size={18} className="shrink-0 text-[#A59BFF]" />
        <div>
          <span className="font-bold text-[#F8FAFC]">Administrative Protection Active:</span> There are currently{" "}
          <span className="font-mono font-bold text-[#67E8D6]">{activeAdminsCount}</span> active
          system administrator account(s). The system automatically prevents demoting or disabling
          the last active administrator.
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="surface-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-2.5 text-[#AAB5C8]/70" />
          <input
            type="text"
            id="input-search-users"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="input-midnight w-full pl-9 pr-3 py-2 text-xs rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs font-semibold text-[#AAB5C8]">Filter Role:</span>
          <select
            id="select-filter-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-midnight text-xs rounded-xl px-3 py-2 font-medium"
          >
            <option value="ALL">All Roles ({users.length})</option>
            <option value="CITIZEN">Citizens ({users.filter((u) => u.role === "CITIZEN").length})</option>
            <option value="AUTHORITY">Authorities ({users.filter((u) => u.role === "AUTHORITY").length})</option>
            <option value="ADMIN">Administrators ({users.filter((u) => u.role === "ADMIN").length})</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="surface-card overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-[#AAB5C8] text-xs">Loading user registry...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-[#0B1326] text-[11px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  <th className="py-3.5 px-6">ID & User Details</th>
                  <th className="py-3.5 px-6">Contact Phone</th>
                  <th className="py-3.5 px-6">Registered</th>
                  <th className="py-3.5 px-6">System Role</th>
                  <th className="py-3.5 px-6 text-center">Account Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center font-bold text-[#F8FAFC] text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-[#AAB5C8]/80">#{formatShortId(u.id)}</span>
                            <span className="font-bold text-[#F8FAFC]">{u.name}</span>
                          </div>
                          <p className="text-[11px] text-[#AAB5C8] font-mono">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 font-mono text-[11px] text-[#AAB5C8] whitespace-nowrap">
                      {u.phone || "Not provided"}
                    </td>

                    <td className="py-4 px-6 font-mono text-[11px] text-[#AAB5C8] whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {getRoleIcon(u.role)}
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                          className="input-midnight text-xs rounded-lg px-2 py-1 font-semibold cursor-pointer"
                        >
                          <option value="CITIZEN">Citizen</option>
                          <option value="AUTHORITY">Authority</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                          u.enabled
                            ? "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/35 hover:bg-[#22C55E]/25"
                            : "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35 hover:bg-[#EF4444]/25"
                        }`}
                        title="Click to toggle active/disabled status"
                      >
                        {u.enabled ? (
                          <>
                            <CheckCircle2 size={12} /> Active
                          </>
                        ) : (
                          <>
                            <XCircle size={12} /> Disabled
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#8DBDFF] hover:text-[#67E8D6] px-2.5 py-1 rounded-lg hover:bg-[#579BFF]/15 transition-colors cursor-pointer"
                        title="View user details"
                      >
                        <Eye size={13} />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className="text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] px-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {u.enabled ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <Modal
          isOpen={!!selectedUser}
          onClose={() => setSelectedUser(null)}
          title={`User Profile: ${selectedUser.name}`}
          subtitle={`Account ID #${selectedUser.id}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 p-3 bg-[#0B1326] rounded-xl border border-white/10">
              <div className="w-12 h-12 rounded-xl bg-gradient-brand text-white flex items-center justify-center font-black text-base shadow-sm">
                {selectedUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#F8FAFC]">{selectedUser.name}</p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#AAB5C8]">
                    {getRoleIcon(selectedUser.role)}
                    <span>{selectedUser.role}</span>
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      selectedUser.enabled
                        ? "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/35"
                        : "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35"
                    }`}
                  >
                    {selectedUser.enabled ? "Active Account" : "Disabled Account"}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  Email Address
                </span>
                <p className="font-mono text-[#F8FAFC] flex items-center gap-1.5">
                  <Mail size={12} className="text-[#AAB5C8]/70" />
                  <span className="truncate">{selectedUser.email}</span>
                </p>
              </div>

              <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  Contact Phone
                </span>
                <p className="font-mono text-[#F8FAFC] flex items-center gap-1.5">
                  <Phone size={12} className="text-[#AAB5C8]/70" />
                  <span>{selectedUser.phone || "Not recorded"}</span>
                </p>
              </div>

              <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  Member Since
                </span>
                <p className="text-[#F8FAFC] flex items-center gap-1.5">
                  <Calendar size={12} className="text-[#AAB5C8]/70" />
                  <span>{formatDate(selectedUser.createdAt)}</span>
                </p>
              </div>

              <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                  Last Profile Update
                </span>
                <p className="text-[#F8FAFC] flex items-center gap-1.5">
                  <Clock size={12} className="text-[#AAB5C8]/70" />
                  <span>{formatDate(selectedUser.updatedAt)}</span>
                </p>
              </div>

              {(selectedUser.department || selectedUser.serviceArea) && (
                <>
                  <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                      Department
                    </span>
                    <p className="text-[#F8FAFC] font-medium">
                      {selectedUser.department || "Not assigned"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-white/10 bg-[#0B1326] space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#AAB5C8]">
                      Service Area
                    </span>
                    <p className="text-[#F8FAFC] font-medium">
                      {selectedUser.serviceArea || "Not assigned"}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleStatus(selectedUser);
                  setSelectedUser(null);
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  selectedUser.enabled
                    ? "bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border-[#EF4444]/35 text-[#FCA5A5]"
                    : "bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border-[#22C55E]/35 text-[#86EFAC]"
                }`}
              >
                {selectedUser.enabled ? "Disable Account" : "Enable Account"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Register New Account Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Register New System Account"
        subtitle="Provision access for citizens, field officers, or administrators"
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Officer James Miller"
              className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="e.g. officer@civic.gov"
              className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+1-555-0155"
              className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
              Role Permission *
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as Role)}
              className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5 font-semibold"
            >
              <option value="AUTHORITY">Authority (Field Officer)</option>
              <option value="ADMIN">Administrator</option>
              <option value="CITIZEN">Citizen</option>
            </select>
          </div>

          {newRole === "AUTHORITY" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  placeholder="e.g. Roads & Drainage"
                  className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
                  Service Area
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={newServiceArea}
                  onChange={(e) => setNewServiceArea(e.target.value)}
                  placeholder="e.g. North Zone / Ward 4"
                  className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#AAB5C8] uppercase tracking-wider mb-1.5">
              Password *
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="input-midnight w-full text-xs rounded-xl px-3.5 py-2.5"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              disabled={isCreating}
              className="px-4 py-2 text-xs font-semibold text-[#AAB5C8] hover:text-[#F8FAFC] hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="btn-brand flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
            >
              {isCreating ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
              <span>Register Account</span>
            </button>
          </div>
        </form>
      </Modal>
      </div>
    </AdminLayout>
  );
};
