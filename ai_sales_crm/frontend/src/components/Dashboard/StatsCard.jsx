export default function StatsCard({ label, value, icon: Icon, color = "indigo" }) {
  const colors = {
    indigo: "bg-indigo-900/30 text-indigo-400",
    green: "bg-green-900/30 text-green-400",
    yellow: "bg-yellow-900/30 text-yellow-400",
    blue: "bg-blue-900/30 text-blue-400",
    purple: "bg-purple-900/30 text-purple-400",
  };
  return (
    <div className="card flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-400">{label}</p>
        <p className="text-3xl font-bold text-white mt-1">{value}</p>
      </div>
      <div className={`p-3 rounded-xl ${colors[color]}`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
  );
}