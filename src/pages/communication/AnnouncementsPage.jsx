    import { useState } from "react";
    import {
    Plus, Pin, PinOff, Trash2, Pencil, Megaphone, Search,
    } from "lucide-react";
    import {
    useGetAllAnnouncementsQuery,
    useCreateAnnouncementMutation,
    useUpdateAnnouncementMutation,
    useTogglePinMutation,
    useDeleteAnnouncementMutation,
    } from "@/features/communication/communicationApi";
    import PageHeader from "@/components/common/PageHeader";
    import { Button } from "@/components/ui/button";
    import { Input } from "@/components/ui/input";
    import { Label } from "@/components/ui/label";
    import { Textarea } from "@/components/ui/textarea";
    import { Badge } from "@/components/ui/badge";
    import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    } from "@/components/ui/dialog";
    import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    } from "@/components/ui/select";
    import ConfirmDialog from "@/components/common/ConfirmDialog";
    import LoadingSpinner from "@/components/common/LoadingSpinner";
    import EmptyState from "@/components/common/EmptyState";
    import { usePermission } from "@/hooks/usePermission";
    import { format } from "date-fns";
    import { toast } from "sonner";

    const TYPE_COLORS = {
    general:   "bg-gray-100 text-gray-600",
    notice:    "bg-blue-100 text-blue-700",
    event:     "bg-purple-100 text-purple-700",
    holiday:   "bg-green-100 text-green-700",
    exam:      "bg-orange-100 text-orange-700",
    fee:       "bg-yellow-100 text-yellow-700",
    result:    "bg-teal-100 text-teal-700",
    emergency: "bg-red-100 text-red-700",
    };
    const PRIORITY_COLORS = {
    low:    "bg-gray-100 text-gray-500",
    medium: "bg-blue-100 text-blue-600",
    high:   "bg-orange-100 text-orange-600",
    urgent: "bg-red-100 text-red-600",
    };
    const ROLES = ["all", "admin", "teacher", "student", "parent", "accountant", "librarian"];
    const TYPES = ["general", "notice", "event", "holiday", "exam", "fee", "result", "emergency"];
    const PRIORITIES = ["low", "medium", "high", "urgent"];

    const emptyForm = {
    title: "", content: "", type: "general", priority: "medium",
    targetAudience: { roles: ["all"], classes: [], sections: [] },
    expiresAt: "",
    };

    const AnnouncementsPage = () => {
    const { can } = usePermission();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState("");
    const [filterPriority, setFilterPriority] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editTarget, setEditTarget] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);

    const params = { page, limit: 20 };
    if (search) params.search = search;
    if (filterType) params.type = filterType;
    if (filterPriority) params.priority = filterPriority;

    const { data, isLoading } = useGetAllAnnouncementsQuery(params);

    // Backend: ApiResponse → { data: { announcements: [], pagination: {} } }
    const rawData = data?.data;
    const announcements = rawData?.announcements ?? (Array.isArray(rawData) ? rawData : []);
    const pagination = rawData?.pagination ?? {};

    const [create, { isLoading: creating }] = useCreateAnnouncementMutation();
    const [update, { isLoading: updating }] = useUpdateAnnouncementMutation();
    const [togglePinMutation] = useTogglePinMutation();
    const [deleteAnn, { isLoading: deleting }] = useDeleteAnnouncementMutation();

    const openCreate = () => { setEditTarget(null); setForm(emptyForm); setErrors({}); setShowForm(true); };
    const openEdit = (ann) => {
        setEditTarget(ann);
        setForm({
        title: ann.title, content: ann.content, type: ann.type, priority: ann.priority,
        targetAudience: ann.targetAudience ?? { roles: ["all"], classes: [], sections: [] },
        expiresAt: ann.expiresAt ? ann.expiresAt.split("T")[0] : "",
        });
        setErrors({});
        setShowForm(true);
    };

    const validate = () => {
        const e = {};
        if (!form.title.trim()) e.title = "Required";
        if (!form.content.trim()) e.content = "Required";
        setErrors(e);
        return !Object.keys(e).length;
    };

    const handleSubmit = async () => {
        if (!validate()) return;
        const payload = {
        title: form.title, content: form.content,
        type: form.type, priority: form.priority,
        targetAudience: form.targetAudience,
        ...(form.expiresAt && { expiresAt: form.expiresAt }),
        };
        try {
        if (editTarget) {
            await update({ id: editTarget._id, ...payload }).unwrap();
            toast.success("Announcement updated");
        } else {
            await create(payload).unwrap();
            toast.success("Announcement published");
        }
        setShowForm(false);
        } catch (err) {
        toast.error(err?.data?.message || "Failed to save");
        }
    };

    const handlePin = async (ann) => {
        try {
        await togglePinMutation(ann._id).unwrap();
        toast.success(ann.isPinned ? "Unpinned" : "Pinned");
        } catch { toast.error("Failed"); }
    };

    const handleDelete = async () => {
        try {
        await deleteAnn(deleteTarget._id).unwrap();
        toast.success("Deleted");
        } catch (err) {
        toast.error(err?.data?.message || "Failed");
        } finally { setDeleteTarget(null); }
    };

    const toggleRole = (role) => {
        const cur = form.targetAudience.roles;
        let next = role === "all" ? ["all"]
        : cur.filter((r) => r !== "all").includes(role)
            ? cur.filter((r) => r !== role && r !== "all") || ["all"]
            : [...cur.filter((r) => r !== "all"), role];
        if (!next.length) next = ["all"];
        setForm((f) => ({ ...f, targetAudience: { ...f.targetAudience, roles: next } }));
    };

    if (isLoading) return <LoadingSpinner />;

    return (
        <div>
        <PageHeader
            title="Announcements"
            subtitle="Broadcast messages to students, teachers, and parents"
            actions={
            can("communication:create") && (
                <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" /> New Announcement</Button>
            )
            }
        />

        {/* Filters */}
        <div className="flex gap-3 mb-5 flex-wrap">
            <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input className="pl-9 h-9 text-sm" placeholder="Search announcements..."
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Select value={filterType || "all"} onValueChange={(v) => { setFilterType(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="h-9 text-sm w-36"><SelectValue placeholder="All Types" /></SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
            </SelectContent>
            </Select>
            <Select value={filterPriority || "all"} onValueChange={(v) => { setFilterPriority(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="h-9 text-sm w-36"><SelectValue placeholder="All Priorities" /></SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                {PRIORITIES.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
            </SelectContent>
            </Select>
        </div>

        {announcements.length === 0 ? (
            <EmptyState
            icon={<Megaphone className="w-10 h-10 text-gray-300" />}
            title="No announcements"
            description={can("communication:create") ? "Create your first announcement" : "No announcements yet"}
            action={can("communication:create") && (
                <Button size="sm" onClick={openCreate}><Plus className="w-4 h-4 mr-1" /> New Announcement</Button>
            )}
            />
        ) : (
            <div className="space-y-3">
            {announcements.map((ann) => (
                <div key={ann._id}
                className={`bg-white border rounded-xl p-5 ${ann.isPinned ? "border-blue-300 bg-blue-50/30" : "border-gray-200"}`}>
                <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                        {ann.isPinned && <Pin className="w-3.5 h-3.5 text-blue-500" />}
                        <h3 className="font-semibold text-gray-900 text-sm">{ann.title}</h3>
                        <Badge className={`${TYPE_COLORS[ann.type] || TYPE_COLORS.general} text-xs capitalize border-0`}>{ann.type}</Badge>
                        <Badge className={`${PRIORITY_COLORS[ann.priority] || PRIORITY_COLORS.medium} text-xs capitalize border-0`}>{ann.priority}</Badge>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{ann.content}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400 flex-wrap">
                        {ann.createdBy && <span>By {ann.createdBy.firstName} {ann.createdBy.lastName}</span>}
                        <span>{format(new Date(ann.publishAt || ann.createdAt), "dd MMM yyyy")}</span>
                        {ann.expiresAt && <span>Expires {format(new Date(ann.expiresAt), "dd MMM yyyy")}</span>}
                        <span className="capitalize">→ {ann.targetAudience?.roles?.join(", ") || "all"}</span>
                    </div>
                    </div>
                    {can("communication:create") && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                        <Button size="icon" variant="ghost"
                        className={`h-8 w-8 ${ann.isPinned ? "text-blue-500 hover:bg-blue-50" : "text-gray-400 hover:bg-gray-100"}`}
                        onClick={() => handlePin(ann)}>
                        {ann.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400 hover:bg-gray-100"
                        onClick={() => openEdit(ann)}>
                        <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-red-400 hover:bg-red-50"
                        onClick={() => setDeleteTarget(ann)}>
                        <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                    </div>
                    )}
                </div>
                </div>
            ))}
            </div>
        )}

        {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-sm text-gray-500 self-center">Page {page} of {pagination.totalPages}</span>
            <Button variant="outline" size="sm" disabled={page === pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
        )}

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
                <DialogTitle>{editTarget ? "Edit Announcement" : "New Announcement"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
                <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Title *</Label>
                <Input className={`h-9 text-sm ${errors.title ? "border-red-300" : ""}`}
                    placeholder="Announcement title" value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                </div>
                <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">Content *</Label>
                <Textarea className={`text-sm min-h-[100px] ${errors.content ? "border-red-300" : ""}`}
                    placeholder="Write your announcement..." value={form.content}
                    onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} />
                {errors.content && <p className="text-xs text-red-500 mt-1">{errors.content}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label className="text-xs font-medium text-gray-600 mb-1">Type</Label>
                    <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                <div>
                    <Label className="text-xs font-medium text-gray-600 mb-1">Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm((f) => ({ ...f, priority: v }))}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
                </div>
                <div>
                <Label className="text-xs font-medium text-gray-600 mb-2">Target Audience</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                    {ROLES.map((role) => (
                    <button key={role} type="button" onClick={() => toggleRole(role)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-all capitalize ${
                        form.targetAudience.roles.includes(role)
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
                        }`}>
                        {role}
                    </button>
                    ))}
                </div>
                </div>
                <div>
                <Label className="text-xs font-medium text-gray-600 mb-1">
                    Expires Date <span className="text-gray-400 font-normal">(optional)</span>
                </Label>
                <Input type="date" className="h-9 text-sm" value={form.expiresAt}
                    onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
                </div>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button onClick={handleSubmit} disabled={creating || updating}>
                {creating || updating ? "Saving..." : editTarget ? "Update" : "Publish"}
                </Button>
            </DialogFooter>
            </DialogContent>
        </Dialog>

        <ConfirmDialog
            open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
            title="Delete Announcement"
            description={`Delete "${deleteTarget?.title}"? This cannot be undone.`}
            confirmText="Delete" variant="destructive"
            onConfirm={handleDelete} isLoading={deleting}
        />
        </div>
    );
    };

    export default AnnouncementsPage;