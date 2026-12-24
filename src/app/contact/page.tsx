"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone, Clock, Send } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Badge, Card } from "@/components/ui/Primitives";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send message.");
      toast.success(data.message);
      setSent(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <section className="bg-[#0B1F3A] bg-hero-grid text-white py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Badge className="bg-sky-400/20 text-sky-200 border-sky-400/30">Contact Support</Badge>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight">We’d love to hear from you</h1>
          <p className="mt-3 text-sm sm:text-base text-blue-100/80">
            Questions about posting roles, managing your account, or enterprise partnerships? Send us a message.
          </p>
        </div>
      </section>

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            {[
              { icon: Mail, title: "Email Us", line: "hello@careerhub.com", sub: "We respond within 1 business day" },
              { icon: Phone, title: "Call Support", line: "+1 (415) 555-0192", sub: "Mon – Fri, 9:00 AM – 6:00 PM PST" },
              { icon: MapPin, title: "Office", line: "540 Market Street, Suite 400", sub: "San Francisco, CA 94104" },
              { icon: Clock, title: "Business Hours", line: "Monday – Friday", sub: "9:00 AM – 6:00 PM PST" },
            ].map((item) => (
              <Card key={item.title} className="p-5 flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0B1F3A]">{item.title}</h2>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{item.line}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.sub}</p>
                </div>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-2 p-6 sm:p-8">
            {sent ? (
              <div className="py-12 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-bold text-[#0B1F3A]">Message Received!</h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Your inquiry has been saved and routed to our support team. We will reply shortly.
                </p>
                <Button variant="outline" onClick={() => setSent(false)} className="mt-3">
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-[#0B1F3A]">Send a Message</h2>
                  <p className="text-sm text-slate-500 mt-0.5">All fields are required.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name" required>Full Name</Label>
                    <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Lee" />
                  </div>
                  <div>
                    <Label htmlFor="email" required>Email Address</Label>
                    <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jordan@example.com" />
                  </div>
                </div>

                <div>
                  <Label htmlFor="subject" required>Subject</Label>
                  <Input id="subject" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="How can we help?" />
                </div>

                <div>
                  <Label htmlFor="message" required>Message</Label>
                  <Textarea id="message" required rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Share details about your question or request..." />
                </div>

                <Button type="submit" size="lg" loading={submitting}>
                  <Send className="h-4 w-4" /> Send Message
                </Button>
              </form>
            )}
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
