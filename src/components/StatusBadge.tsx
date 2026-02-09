const statusConfig: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  open: {
    label: "Open",
    bg: "bg-gray-100",
    text: "text-gray-800",
    dot: "bg-gray-400",
  },
  in_progress: {
    label: "In Progress",
    bg: "bg-blue-100",
    text: "text-blue-800",
    dot: "bg-blue-400",
  },
  needs_review: {
    label: "Needs Review",
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    dot: "bg-yellow-400",
  },
  needs_assistance: {
    label: "Needs Assistance",
    bg: "bg-orange-100",
    text: "text-orange-800",
    dot: "bg-orange-400",
  },
  completed: {
    label: "Completed",
    bg: "bg-green-100",
    text: "text-green-800",
    dot: "bg-green-400",
  },
};

export default function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] ?? statusConfig.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export { statusConfig };
