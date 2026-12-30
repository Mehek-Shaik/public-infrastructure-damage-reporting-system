import React, { useEffect, useState } from "react";
import { categoryAPI } from "../api/client";
import { Category } from "../types";
import { AdminLayout } from "../layouts/AdminLayout";
import { Modal } from "../components/Modal";
import { ConfirmModal } from "../components/ConfirmModal";
import { extractApiError } from "../utils/format";
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

export const CategoryManagementPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await categoryAPI.getAll(false);
      setCategories(res.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load categories"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeedDefaults = async () => {
    setError(null);
    setSuccessMsg(null);
    setIsSaving(true);
    try {
      const res = await categoryAPI.seedDefaults();
      setSuccessMsg(res.message || "Standard categories loaded.");
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, "Failed to load standard categories."));
    } finally {
      setIsSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setActive(true);
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setActive(cat.active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    setError(null);
    try {
      if (editingCategory) {
        await categoryAPI.update(editingCategory.id, {
          name: name.trim(),
          description: description.trim(),
          active,
        });
        setSuccessMsg(`Category "${name}" updated successfully.`);
      } else {
        await categoryAPI.create({
          name: name.trim(),
          description: description.trim(),
          active,
        });
        setSuccessMsg(`Category "${name}" created successfully.`);
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, "Failed to save category"));
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await categoryAPI.delete(deleteTarget.id);
      setSuccessMsg(`Category "${deleteTarget.name}" deleted. Historical reports retain their category name.`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, "Failed to delete category"));
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleActive = async (cat: Category) => {
    try {
      await categoryAPI.update(cat.id, { active: !cat.active });
      loadCategories();
    } catch (err) {
      setError(extractApiError(err, "Failed to toggle status"));
    }
  };

  return (
    <AdminLayout
      title="Categories"
      breadcrumb="Admin Console / Categories"
      actions={
        <>
          <button
            type="button"
            onClick={handleSeedDefaults}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Layers size={14} />
            <span className="hidden sm:inline">Load Standard 9</span>
          </button>
          <button
            type="button"
            id="btn-add-category"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Category</span>
          </button>
        </>
      }
    >
      <div className="space-y-5">

      {error && (
        <div className="flex items-center gap-2 p-3.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-2xl">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Categories Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 text-xs">Loading categories...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Category Name</th>
                  <th className="py-3.5 px-6">Description</th>
                  <th className="py-3.5 px-6 text-center">Active Status</th>
                  <th className="py-3.5 px-6 text-center">Linked Reports</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                      {cat.name}
                    </td>
                    <td className="py-4 px-6 text-slate-600 max-w-md">
                      {cat.description || "No description"}
                    </td>
                    <td className="py-4 px-6 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleActive(cat)}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                          cat.active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200"
                        }`}
                      >
                        {cat.active ? (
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
                    <td className="py-4 px-6 text-center font-mono font-bold text-slate-700 whitespace-nowrap">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-xs">
                        {cat.issueCount || 0}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit category"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete category"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Modal (Create/Edit) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? "Edit Category" : "Add Infrastructure Category"}
        subtitle="Manage available civic hazard categories"
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Category Name *
            </label>
            <input
              type="text"
              id="input-cat-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Water Main Leakage"
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description & Guidelines
            </label>
            <textarea
              id="input-cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Guidelines for citizens when reporting this type of issue..."
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="checkbox-cat-active"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
            <label htmlFor="checkbox-cat-active" className="text-xs font-medium text-slate-700 cursor-pointer">
              Active (Visible in citizen reporting form)
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={isSaving}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="btn-save-category"
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              <span>{editingCategory ? "Save Changes" : "Create Category"}</span>
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name || ""}"? Existing reports using this category will keep their historical label intact.`}
        confirmLabel="Delete Category"
        variant="danger"
        isLoading={isDeleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
      </div>
    </AdminLayout>
  );
};
