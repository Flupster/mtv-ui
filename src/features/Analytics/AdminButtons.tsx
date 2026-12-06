import { useEffect, useState } from "react";
import { socket } from "@/lib/socket";
import useAuthStore from "@/features/Auth/authStore";

type ActionProps = {
  label: string;
  onRun: () => void;
  /** Ask for a second click first: for actions that disrupt everyone watching. */
  confirm?: boolean;
  danger?: boolean;
};

const CONFIRM_WINDOW_MS = 3000;

const Action = ({ label, onRun, confirm = false, danger = false }: ActionProps) => {
  const [armed, setArmed] = useState(false);

  // Disarm if the second click doesn't come.
  useEffect(() => {
    if (!armed) return;
    const timeout = setTimeout(() => setArmed(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timeout);
  }, [armed]);

  const onClick = () => {
    if (confirm && !armed) return setArmed(true);
    setArmed(false);
    onRun();
  };

  const tone = armed
    ? "border-red-400/70 bg-red-500/30 text-white"
    : danger
      ? "border-red-400/30 bg-red-500/10 text-red-200 hover:border-red-400/60 hover:bg-red-500/20 hover:text-white"
      : "border-white/15 bg-white/5 hover:border-white/30 hover:bg-white/10 hover:text-white";

  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`px-2.5 py-1 rounded-md border cursor-pointer whitespace-nowrap transition-colors ${tone}`}
    >
      {armed ? "Click again to confirm" : label}
    </button>
  );
};

const AdminButtons = () => {
  const { user } = useAuthStore();

  if (!user) return null;

  return (
    <>
      <Action label="Sync clients" onRun={() => socket.emit("sync-clients")} />
      <Action label="Restart from 0s" confirm onRun={() => socket.emit("update-start-time", +new Date())} />
      <Action label="Reload clients" confirm onRun={() => socket.emit("reload")} />
      <Action label="Stop stream" confirm danger onRun={() => socket.emit("stop-stream")} />
    </>
  );
};

export default AdminButtons;
