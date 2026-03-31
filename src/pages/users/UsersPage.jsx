// src/pages/users/UsersPage.jsx
import { useState } from "react";
import {
  Plus, Search, Pencil, Trash2, ShieldOff, Shield,
  KeyRound, Users, ChevronDown,
} from "lucide-react";
import {
  useGetAllUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useSuspendUserMutation,
  useDeleteUserMutation,
  useResetUserPasswordMutation,
} from "@/features/users/userApi";
import PageHeader from "@/components/common/PageHeader";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";

const ROLES = ["admin", "teacher", "student", "parent", "accountant", "librarian"];

const ROLE_COLORS = {
  super_admin: "bg-purple-100 text-purple-700",
  admin:       "bg-blue-100 text-blue-700",
  teacher:     "bg-green-100 text-green-700",
  student:     "bg-yellow-100 text-yellow-700",
  parent:      "bg-orange-100 text-orange-700",
  accountant:  "bg-teal-100 text-teal-700",
  librarian:   "bg-pink-100 text-pink-700",
};

const STATUS_COLORS = {
  active:    "bg-green-100 text-green-700",
  inactive:  "bg-gray-100 text-gray-500",
  suspended: "bg-red-100 text-red-600",
};

const emptyForm = {
  firstName: "", lastName: "", email: "", phone: "",
  password: "", role: "teacher", status: "active",
};

const getInitials = (first, last) =>
  `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase();

const UsersPage = () => {
  const [page, setPage]               = useState(1);
  const [search, setSearch]           = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterRole, setFilterRole]   = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [showForm, setShowForm]       = useState(false);
  const [editTarget, setEditTarget]   = useState(null);
  const [form, setForm]               = useState(emptyForm);
  const [errors, setErrors]           = useState({});

  const [deleteTarget, setDeleteTarget]   = useState(null);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [resetTarget, setResetTarget]     = useState(null);
  const [newPasswordVal, setNewPasswordVal] = useState("");

  const params = { page, limit: 15 };
  if (search)       params.search = search;
  if (filterRole)   params.role   = filterRole;
  if (filterStatus) params.status = filterStatus;

  const { data, isLoading } = useGetAllUsersQuery(params);
  const users      = data?.data?.users || [];
  const pagination = data?.data?.pagination || {};

  const [createUser,  { isLoading: creating }]   = useCreateUserMutation();
  const [updateUser,  { isLoading: updating }]   = useUpdateUserMutation();
  const [suspendUser, { isLoading: suspending }] = useSuspendUserMutation();
  const [deleteUser,  { isLoading: deleting }]   = useDeleteUserMutation();
  const [resetPw,     { isLoading: resetting }]  = useResetUserPasswordMutation();

  const openCreate = () => {
    setEditTarget(null);
    setForm(emptyForm);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (user) => {
    setEditTarget(user);
    setForm({
      firstName: user.firstName,
      lastName:  user.lastName,
      email:     user.email,
      phone:     user.phone || "",
      role:      user.role,
      status:    user.status,
      password:  "",
    });
    setErrors({});
    setShowForm(true);
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "Required";
    if (!form.lastName.trim())  e.lastName  = "Required";
    if (!form.email.trim())     e.email     = "Required";
    if (!editTarget && form.password.length < 8) e.password = "Min 8 characters";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const payload = {
      firstName: form.firstName,
      lastName:  form.lastName,
      email:     form.email,
      phone:     form.phone,
      role:      form.role,
      status:    form.status,
      ...(form.password && { password: form.password }),
    };
    try {
      if (editTarget) {
        await updateUser({ id: editTarget._id, ...payload }).unwrap();
        toast.success("User updated");
      } else {
        await createUser(payload).unwrap();
        toast.success("User created");
      }
      setShowForm(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save user");
    }
  };

  const handleSuspend = async () => {
    try {
      const res = await suspendUser(suspendTarget._id).unwrap();
      toast.success(res?.data?.status === "suspended" ? "User suspended" : "User reactivated");
    } catch (err) {
      toast.error(err?.data?.message || "Failed");
    } finally { setSuspendTarget(null); }
  };

  const handleDelete = async () => {
    try {
      await deleteUser(deleteTarget._id).unwrap();
      toast.success("User deleted");
    } catch (err) {
      toast.error(err?.data?.message || "Failed");
    } finally { setDeleteTarget(null); }
  };

  const handleResetPassword = async () => {
    if (newPasswordVal.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    try {
      await resetPw({ id: resetTarget._id, newPassword: newPasswordVal }).unwrap();
      toast.success("Password reset successfully");
      setResetTarget(null);
      setNewPasswordVal("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed");
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle="Create and manage all system users"
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" /> New User
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            className="pl-9 h-9 text-sm" placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setSearch(searchInput); setPage(1); } }}
          />
        </div>
        <Select value={filterRole || "all"} onValueChange={(v) => { setFilterRole(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="h-9 text-sm w-36"><SelectValue placeholder="All Roles" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {["super_admin", ...ROLES].map((r) => (
              <SelectItem key={r} value={r} className="capitalize">{r.replace("_", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus || "all"} onValueChange={(v) => { setFilterStatus(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="h-9 text-sm w-36"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        {["admin", "teacher", "student", "parent", "accountant", "librarian"].map((role) => {
          const count = users.filter((u) => u.role === role).length;
          return (
            <div key={role} className="bg-white border border-gray-200 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-gray-900">{count}</p>
              <p className="text-xs text-gray-500 capitalize">{role}s</p>
            </div>
          );
        })}
      </div>

      {/* User list */}
      {users.length === 0 ? (
        <EmptyState
          icon={<Users className="w-10 h-10 text-gray-300" />}
          title="No users found"
          description="Create your first user"
          action={<Button size="sm" onClick={openCreate}><Plus className="w-4 h-4 mr-1" /> New User</Button>}
        />
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Role</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Joined</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 flex-shrink-0">
                        <AvatarFallback className={`text-xs font-semibold ${ROLE_COLORS[user.role]?.split(" ")[0]} ${ROLE_COLORS[user.role]?.split(" ")[1]}`}>
                          {getInitials(user.firstName, user.lastName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={`${ROLE_COLORS[user.role] || "bg-gray-100 text-gray-600"} border-0 text-xs capitalize`}>
                      {user.role.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <Badge className={`${STATUS_COLORS[user.status] || "bg-gray-100"} border-0 text-xs capitalize`}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-xs text-gray-400">
                    {format(new Date(user.createdAt), "dd MMM yyyy")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400 hover:bg-gray-100"
                        onClick={() => openEdit(user)} title="Edit">
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400 hover:bg-amber-50 hover:text-amber-600"
                        onClick={() => { setResetTarget(user); setNewPasswordVal(""); }} title="Reset password">
                        <KeyRound className="w-3.5 h-3.5" />
                      </Button>
                      {user.role !== "super_admin" && (
                        <Button size="icon" variant="ghost"
                          className={`h-8 w-8 ${user.status === "suspended" ? "text-green-500 hover:bg-green-50" : "text-orange-400 hover:bg-orange-50"}`}
                          onClick={() => setSuspendTarget(user)}
                          title={user.status === "suspended" ? "Reactivate" : "Suspend"}>
                          {user.status === "suspended" ? <Shield className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
                        </Button>
                      )}
                      {user.role !== "super_admin" && (
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-red-400 hover:bg-red-50"
                          onClick={() => setDeleteTarget(user)} title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-5">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-sm text-gray-500 self-center">Page {page} of {pagination.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit User" : "Create New User"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">First Name *</Label>
                <Input className={`h-9 text-sm ${errors.firstName ? "border-red-300" : ""}`}
                  value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} />
                {errors.firstName && <p className="text-xs text-red-500 mt-0.5">{errors.firstName}</p>}
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Last Name *</Label>
                <Input className={`h-9 text-sm ${errors.lastName ? "border-red-300" : ""}`}
                  value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} />
                {errors.lastName && <p className="text-xs text-red-500 mt-0.5">{errors.lastName}</p>}
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Email *</Label>
              <Input type="email" className={`h-9 text-sm ${errors.email ? "border-red-300" : ""}`}
                value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                disabled={!!editTarget} />
              {errors.email && <p className="text-xs text-red-500 mt-0.5">{errors.email}</p>}
              {editTarget && <p className="text-xs text-gray-400 mt-0.5">Email cannot be changed</p>}
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Phone</Label>
              <Input className="h-9 text-sm" value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Role *</Label>
                <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r} className="capitalize">{r.replace("_", " ")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">
                {editTarget ? "New Password (leave blank to keep current)" : "Password *"}
              </Label>
              <Input type="password" className={`h-9 text-sm ${errors.password ? "border-red-300" : ""}`}
                placeholder={editTarget ? "Leave blank to keep current" : "Min 8 characters"}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
              {errors.password && <p className="text-xs text-red-500 mt-0.5">{errors.password}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={creating || updating}>
              {creating || updating ? "Saving..." : editTarget ? "Update" : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetTarget} onOpenChange={() => setResetTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Set a new password for <strong>{resetTarget?.firstName} {resetTarget?.lastName}</strong>.
          </p>
          <div className="py-2">
            <Label className="text-xs font-medium text-gray-600 mb-1">New Password</Label>
            <Input type="password" placeholder="Min 8 characters" className="h-9 text-sm"
              value={newPasswordVal} onChange={(e) => setNewPasswordVal(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResetTarget(null)}>Cancel</Button>
            <Button onClick={handleResetPassword} disabled={resetting}>
              {resetting ? "Resetting..." : "Reset Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend Confirm */}
      <ConfirmDialog
        open={!!suspendTarget} onOpenChange={() => setSuspendTarget(null)}
        title={suspendTarget?.status === "suspended" ? "Reactivate User" : "Suspend User"}
        description={
          suspendTarget?.status === "suspended"
            ? `Reactivate ${suspendTarget?.firstName} ${suspendTarget?.lastName}? They will be able to log in again.`
            : `Suspend ${suspendTarget?.firstName} ${suspendTarget?.lastName}? They won't be able to log in.`
        }
        confirmText={suspendTarget?.status === "suspended" ? "Reactivate" : "Suspend"}
        variant={suspendTarget?.status === "suspended" ? "default" : "destructive"}
        onConfirm={handleSuspend} isLoading={suspending}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete User"
        description={`Permanently delete ${deleteTarget?.firstName} ${deleteTarget?.lastName}? This cannot be undone.`}
        confirmText="Delete" variant="destructive"
        onConfirm={handleDelete} isLoading={deleting}
      />
    </div>
  );
};

export default UsersPage;