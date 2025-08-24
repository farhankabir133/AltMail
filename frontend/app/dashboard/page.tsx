// Dashboard page for Next.js 14 frontend
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../components/api";
import { getToken, isLoggedIn } from "../components/auth";

export default function DashboardPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push("/login");
      return;
    }
    apiFetch("/inbox", {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(res => setMessages(res.messages))
      .catch(err => setError(err.message || "Failed to fetch inbox"));
  }, [router]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Inbox</h1>
      {error && <div className="text-red-500 mb-2">{error}</div>}
      <ul className="space-y-2">
        {messages.map((msg, i) => (
          <li key={i} className="p-4 bg-white dark:bg-gray-800 rounded shadow">
            <div className="font-semibold">{msg.subject}</div>
            <div className="text-sm text-gray-500">From: {msg.from}</div>
            <div className="text-sm text-gray-500">To: {msg.to}</div>
            <div className="mt-2">{msg.body}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
