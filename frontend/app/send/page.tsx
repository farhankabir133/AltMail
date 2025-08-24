// Send message page for Next.js 14 frontend
"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../components/api";
import { getToken, isLoggedIn } from "../components/auth";

export default function SendPage() {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push("/login");
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await apiFetch("/send-message", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ to, subject, body }),
      });
      setSuccess("Message sent!");
      setTo(""); setSubject(""); setBody("");
    } catch (err: any) {
      setError(err.message || "Failed to send message");
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Send Message</h1>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
        <input
          type="email"
          className="w-full p-2 border rounded"
          placeholder="To (email)"
          value={to}
          onChange={e => setTo(e.target.value)}
          required
        />
        <input
          type="text"
          className="w-full p-2 border rounded"
          placeholder="Subject"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          required
        />
        <textarea
          className="w-full p-2 border rounded"
          placeholder="Message body"
          value={body}
          onChange={e => setBody(e.target.value)}
          required
        />
        {error && <div className="text-red-500 text-sm">{error}</div>}
        {success && <div className="text-green-600 text-sm">{success}</div>}
        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Send</button>
      </form>
    </div>
  );
}
