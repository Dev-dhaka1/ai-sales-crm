"use client";

import { leadsAPI } from "@/services/api";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Edit2, Trash2, ExternalLink } from "lucide-react";

const STATUS_STYLES = {
  new: "bg-gray-700 text-gray-300",
  researching: "bg-blue-900 text-blue-300",
  qualified: "bg-green-900 text-green-300",
  unqualified: "bg-red-900 text-red-300",
  outreach_sent: "bg-yellow-900 text-yellow-300",
  replied: "bg-purple-900 text-purple-300",
  meeting_booked: "bg-indigo-900 text-indigo-300",
  closed_won: "bg-emerald-900 text-emerald-300",
  closed_lost: "bg-gray-800 text-gray-500",
};

export default function LeadRow({ lead, selected, onSelect, onEdit, onRefresh }) {
  const router = useRouter();

  const handleDelete = async () => {
    if (!confirm("Delete this lead?")) return;
    try {
      await leadsAPI.delete(lead.id);
      toast.success("Lead deleted");
      onRefresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <tr className="hover:bg-gray-800/50 transition-colors">
      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          className="rounded border-gray-600"
        />
      </td>
      <td className="px-4 py-3">
        <div>
          <p className="font-medium text-white">
            {lead.first_name} {lead.last_name || ""}
          </p>
          <p className="text-gray-500 text-xs">{lead.email || "—"}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <div>
          <p className="text-gray-200">{lead.company || "—"}</p>
          <p className="text-gray-500 text-xs">{lead.job_title || ""}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className={`badge ${STATUS_STYLES[lead.status] || "bg-gray-700 text-gray-300"} capitalize`}>
          {lead.status.replace(/_/g, " ")}
        </span>
      </td>
      <td className="px-4 py-3">
        {lead.qualification_score !== null && lead.qualification_score !== undefined ? (
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-gray-800 rounded-full h-1.5 w-16">
              <div
                className={`h-1.5 rounded-full ${
                  lead.qualification_score >= 70
                    ? "bg-green-500"
                    : lead.qualification_score >= 40
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
                style={{ width: `${lead.qualification_score}%` }}
              />
            </div>
            <span className="text-xs text-gray-400">{Math.round(lead.qualification_score)}</span>
          </div>
        ) : (
          <span className="text-gray-600 text-xs">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-gray-500 text-xs">
        {new Date(lead.created_at).toLocaleDateString()}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => router.push(`/leads/${lead.id}`)}
            className="p-1.5 text-gray-500 hover:text-indigo-400 transition-colors"
            title="View"
          >
            <ExternalLink className="h-4 w-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-500 hover:text-white transition-colors"
            title="Edit"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}