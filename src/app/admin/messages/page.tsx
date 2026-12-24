"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Badge, Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import { timeAgo } from "@/lib/utils";

interface Msg {
  id: string; name: string; email: string; subject: string; message: string;
  status: "UNREAD" | "READ" | "RESOLVED"; createdAt: string;
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/activity", { cache: "no-store" });
      const d = await res.json();
      setMessages(d.messages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markStatus = async (id: string, status: string) => {
    await fetch("/api/admin/activity", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    toast.success("Message updated.");
    await load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/activity?id=${id}`, { method: "DELETE" });
    toast.success("Message deleted.");
    await load();
  };

  return (
    <AdminLayoutShell title="Contact Messages" subtitle="Review inquiries submitted through the public Contact page.">
      {loading ? <Skeleton className="h-64" /> : messages.length === 0 ? (
        <EmptyState icon={<MessageSquare className="h-6 w-6" />} title="No contact messages" description="Messages submitted by visitors will appear here." />
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-[#0B1F3A]">{m.subject}</h3>
                    <Badge variant={m.status === "RESOLVED" ? "success" : m.status === "READ" ? "default" : "warning"}>{m.status}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">From {m.name} ({m.email}) · {timeAgo(m.createdAt)}</p>
                  <p className="mt-3 text-sm text-slate-700 whitespace-pre-line">{m.message}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {m.status !== "RESOLVED" && (
                    <Button size="sm" variant="outline" onClick={() => markStatus(m.id, "RESOLVED")}>
                      <Check className="h-3.5 w-3.5" /> Resolve
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => remove(m.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminLayoutShell>
  );
}
