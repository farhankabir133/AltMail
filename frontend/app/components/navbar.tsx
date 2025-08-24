"use client";
import { useState } from "react";

export default function Navbar() {
  const [dark, setDark] = useState(false);
  function toggleDark() {
    setDark(d => {
      if (!d) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return !d;
    });
  }
  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-white dark:bg-gray-900 shadow">
      <div className="font-bold text-lg">AltMail</div>
      <div className="flex items-center gap-4">
        <a href="/dashboard" className="hover:underline">Dashboard</a>
        <a href="/send" className="hover:underline">Send</a>
        <button onClick={toggleDark} className="ml-4 px-2 py-1 rounded bg-gray-200 dark:bg-gray-700">
          {dark ? "🌙" : "☀️"}
        </button>
      </div>
    </nav>
  );
}
