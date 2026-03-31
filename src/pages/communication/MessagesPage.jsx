import { useState, useEffect, useRef } from "react";
import { Plus, Send, Inbox, MailOpen, Trash2, Reply, Search, X, ChevronDown } from "lucide-react";
import {
  useGetInboxQuery,
  useGetSentMessagesQuery,
  useGetMessageByIdQuery,
  useSendMessageMutation,
  useDeleteMessageMutation,
} from "@/features/communication/communicationApi";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import { useGetTeachersQuery } from "@/features/teachers/teacherApi";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { format } from "date-fns";
import { toast } from "sonner";

// ── UserSearchInput ──────────────────────────────────────────
// Lets you pick one or more users by searching name
const UserSearchInput = ({ value, onChange }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Fetch students + teachers for search
  const { data: studentData } = useGetStudentsQuery({ limit: 200 });
  const { data: teacherData } = useGetTeachersQuery({ limit: 200 });

  const students = (studentData?.data?.students || []).map((s) => ({
    id: s.user?._id || s._id,
    name: `${s.user?.firstName || ""} ${s.user?.lastName || ""}`.trim(),
    role: "student",
    sub: s.admissionNumber,
  }));
  const teachers = (teacherData?.data?.teachers || []).map((t) => ({
    id: t.user?._id || t._id,
    name: `${t.user?.firstName || ""} ${t.user?.lastName || ""}`.trim(),
    role: "teacher",
    sub: t.employeeId,
  }));
  const allUsers = [...teachers, ...students];

  const filtered = query.length > 0
    ? allUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(query.toLowerCase()) ||
          u.sub?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : [];

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const addUser = (user) => {
    if (!value.find((v) => v.id === user.id)) {
      onChange([...value, user]);
    }
    setQuery("");
    setOpen(false);
  };

  const removeUser = (id) => onChange(value.filter((v) => v.id !== id));

  return (
    <div ref={ref} className="relative">
      {/* Selected tags */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {value.map((u) => (
            <span key={u.id}
              className="flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-full px-2.5 py-1">
              <span className="font-medium">{u.name}</span>
              <span className="text-blue-400 capitalize">({u.role})</span>
              <button type="button" onClick={() => removeUser(u.id)} className="text-blue-400 hover:text-blue-700 ml-0.5">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        <Input
          className="pl-8 h-9 text-sm"
          placeholder="Search by name or ID..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => query && setOpen(true)}
        />
      </div>

      {/* Dropdown */}
      {open && filtered.length > 0 && (
        <div className="absolute z-50 top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          {filtered.map((u) => (
            <button key={u.id} type="button"
              className="w-full text-left flex items-center gap-3 px-3 py-2 hover:bg-blue-50 transition-colors"
              onClick={() => addUser(u)}>
              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-blue-600">
                  {u.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-900">{u.name}</p>
                <p className="text-xs text-gray-400 capitalize">{u.role} · {u.sub}</p>
              </div>
            </button>
          ))}
        </div>
      )}
      {open && query.length > 0 && filtered.length === 0 && (
        <div className="absolute z-50 top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-3">
          <p className="text-xs text-gray-400">No users found matching "{query}"</p>
        </div>
      )}
    </div>
  );
};

// ── Main MessagesPage ────────────────────────────────────────
const emptyCompose = { recipients: [], subject: "", body: "" };

const MessagesPage = () => {
  const [tab, setTab] = useState("inbox");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [showCompose, setShowCompose] = useState(false);
  const [compose, setCompose] = useState(emptyCompose);
  const [composeErrors, setComposeErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replyTarget, setReplyTarget] = useState(null);

  const params = { page, limit: 20, ...(search && { search }) };
  const { data: inboxData, isLoading: inboxLoading } = useGetInboxQuery(params, { skip: tab !== "inbox" });
  const { data: sentData, isLoading: sentLoading } = useGetSentMessagesQuery(params, { skip: tab !== "sent" });
  const { data: msgData } = useGetMessageByIdQuery(selectedId, { skip: !selectedId });

  const [sendMessage, { isLoading: sending }] = useSendMessageMutation();
  const [deleteMsg, { isLoading: deleting }] = useDeleteMessageMutation();

  const messages = tab === "inbox" ? (inboxData?.data?.messages || []) : (sentData?.data?.messages || []);
  const pagination = tab === "inbox" ? (inboxData?.data?.pagination || {}) : (sentData?.data?.pagination || {});
  const isLoading = tab === "inbox" ? inboxLoading : sentLoading;
  const selectedMsg = msgData?.data;

  const openCompose = (replyMsg = null) => {
    setReplyTarget(replyMsg);
    if (replyMsg) {
      const sender = replyMsg.sender;
      setCompose({
        recipients: sender ? [{
          id: sender._id,
          name: `${sender.firstName} ${sender.lastName}`,
          role: sender.role,
          sub: "",
        }] : [],
        subject: replyMsg.subject?.startsWith("Re:") ? replyMsg.subject : `Re: ${replyMsg.subject}`,
        body: "",
        parentMessage: replyMsg._id,
        threadId: replyMsg.threadId || replyMsg._id,
      });
    } else {
      setCompose(emptyCompose);
    }
    setComposeErrors({});
    setShowCompose(true);
  };

  const validateCompose = () => {
    const e = {};
    if (!compose.recipients.length) e.recipients = "Select at least one recipient";
    if (!compose.subject?.trim()) e.subject = "Required";
    if (!compose.body?.trim()) e.body = "Required";
    setComposeErrors(e);
    return !Object.keys(e).length;
  };

  const handleSend = async () => {
    if (!validateCompose()) return;
    // Backend expects: recipients = array of user ID strings
    const payload = {
      recipients: compose.recipients.map((r) => r.id),
      subject: compose.subject,
      body: compose.body,
      ...(compose.parentMessage && { parentMessage: compose.parentMessage }),
      ...(compose.threadId && { threadId: compose.threadId }),
    };
    try {
      await sendMessage(payload).unwrap();
      toast.success("Message sent");
      setShowCompose(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMsg(deleteTarget._id).unwrap();
      toast.success("Message deleted");
      if (selectedId === deleteTarget._id) setSelectedId(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete");
    } finally { setDeleteTarget(null); }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle="Direct messages between staff, students, and parents"
        actions={
          <Button onClick={() => openCompose()}>
            <Plus className="w-4 h-4 mr-2" /> Compose
          </Button>
        }
      />

      <div className="flex gap-4" style={{ height: "calc(100vh - 220px)", minHeight: "500px" }}>
        {/* Left — list */}
        <div className="w-80 flex-shrink-0 bg-white border border-gray-200 rounded-xl flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-100">
            {[{ id: "inbox", label: "Inbox" }, { id: "sent", label: "Sent" }].map(({ id, label }) => (
              <button key={id} onClick={() => { setTab(id); setPage(1); setSelectedId(null); }}
                className={`flex-1 py-3 text-sm font-medium transition-all ${
                  tab === id ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-500 hover:text-gray-700"
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <Input className="pl-8 h-8 text-xs" placeholder="Search messages..."
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>

          {/* Message list */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center h-32"><LoadingSpinner size="sm" /></div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-gray-400">
                <MailOpen className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-xs">No messages</p>
              </div>
            ) : (
              messages.map((msg) => {
                const unread = tab === "inbox" && msg.recipients?.some((r) => !r.isRead);
                return (
                  <button key={msg._id} onClick={() => setSelectedId(msg._id)}
                    className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-all ${
                      selectedId === msg._id ? "bg-blue-50 border-l-2 border-l-blue-500" : ""
                    }`}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className={`text-xs truncate ${unread ? "font-bold text-gray-900" : "font-medium text-gray-700"}`}>
                        {tab === "inbox"
                          ? `${msg.sender?.firstName || ""} ${msg.sender?.lastName || ""}`
                          : msg.recipients?.map((r) => `${r.user?.firstName || ""} ${r.user?.lastName || ""}`).join(", ")}
                      </span>
                      <span className="text-xs text-gray-400 flex-shrink-0 ml-1">
                        {format(new Date(msg.createdAt), "dd MMM")}
                      </span>
                    </div>
                    <p className={`text-xs truncate ${unread ? "font-semibold text-gray-800" : "text-gray-600"}`}>
                      {msg.subject}
                    </p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{msg.body}</p>
                    {unread && <span className="inline-block w-2 h-2 rounded-full bg-blue-500 mt-1" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-between items-center px-3 py-2 border-t border-gray-100">
              <Button variant="ghost" size="sm" className="h-7 text-xs px-2"
                disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <span className="text-xs text-gray-400">{page}/{pagination.totalPages}</span>
              <Button variant="ghost" size="sm" className="h-7 text-xs px-2"
                disabled={page === pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </div>

        {/* Right — detail */}
        <div className="flex-1 bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
          {!selectedId || !selectedMsg ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <MailOpen className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Select a message to read</p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="px-6 py-4 border-b border-gray-100">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-semibold text-gray-900 text-base">{selectedMsg.subject}</h2>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                      <span>From: <span className="font-medium text-gray-700">
                        {selectedMsg.sender?.firstName} {selectedMsg.sender?.lastName}
                      </span> <span className="text-gray-400 capitalize">({selectedMsg.sender?.role})</span></span>
                      <span>{format(new Date(selectedMsg.createdAt), "dd MMM yyyy, h:mm a")}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      To: {selectedMsg.recipients?.map((r) => `${r.user?.firstName || ""} ${r.user?.lastName || ""}`).join(", ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" className="h-8 text-xs"
                      onClick={() => openCompose(selectedMsg)}>
                      <Reply className="w-3.5 h-3.5 mr-1" /> Reply
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-400 hover:bg-red-50"
                      onClick={() => setDeleteTarget(selectedMsg)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{selectedMsg.body}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compose Dialog */}
      <Dialog open={showCompose} onOpenChange={setShowCompose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{replyTarget ? "Reply" : "New Message"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">To *</Label>
              <UserSearchInput
                value={compose.recipients}
                onChange={(v) => setCompose((c) => ({ ...c, recipients: v }))}
              />
              {composeErrors.recipients && (
                <p className="text-xs text-red-500 mt-1">{composeErrors.recipients}</p>
              )}
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Subject *</Label>
              <Input className={`h-9 text-sm ${composeErrors.subject ? "border-red-300" : ""}`}
                placeholder="Message subject" value={compose.subject}
                onChange={(e) => setCompose((c) => ({ ...c, subject: e.target.value }))} />
              {composeErrors.subject && <p className="text-xs text-red-500 mt-1">{composeErrors.subject}</p>}
            </div>
            <div>
              <Label className="text-xs font-medium text-gray-600 mb-1">Message *</Label>
              <Textarea className={`text-sm min-h-[120px] ${composeErrors.body ? "border-red-300" : ""}`}
                placeholder="Write your message..." value={compose.body}
                onChange={(e) => setCompose((c) => ({ ...c, body: e.target.value }))} />
              {composeErrors.body && <p className="text-xs text-red-500 mt-1">{composeErrors.body}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCompose(false)}>Cancel</Button>
            <Button onClick={handleSend} disabled={sending}>
              <Send className="w-3.5 h-3.5 mr-2" />{sending ? "Sending..." : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}
        title="Delete Message" description="Delete this message? This cannot be undone."
        confirmText="Delete" variant="destructive"
        onConfirm={handleDelete} isLoading={deleting}
      />
    </div>
  );
};

export default MessagesPage;