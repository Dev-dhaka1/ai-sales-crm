"use client";

import { Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Navbar({ title }) {
  const { user } = useAuth();
  return (
    <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6 sticky top-0 z-30">
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <div className="flex items-center gap-4">
        <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-indigo-500" />
        </button>
        <div className="h-8 w-8 rounded-full bg-indigo-700 flex items-center justify-center text-sm font-bold text-white">
          {user?.full_name?.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
}