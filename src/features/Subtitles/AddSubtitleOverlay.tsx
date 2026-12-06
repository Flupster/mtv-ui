import { useState } from "react";
import { toast } from "react-toastify";
import { FileArrowUp, FileText } from "@phosphor-icons/react";
import Overlay from "@/components/ui/Overlay";
import useAuthStore from "@/features/Auth/authStore";
import useHotkeys from "@/hooks/useHotkeys";
import Panel from "@/components/ui/Panel";
import { BUTTON, BUTTON_PRIMARY, INPUT, LABEL } from "@/components/ui/styles";

type LoadedFile = { name: string; vtt: string; cues: number };

const convertSrtToVtt = (srt: string): string =>
  "WEBVTT FILE\r\n\r\n".concat(
    srt
      .replace(/\{\\([ibu])\}/g, "</$1>")
      .replace(/\{\\([ibu])1\}/g, "<$1>")
      .replace(/\{([ibu])\}/g, "<$1>")
      .replace(/\{\/([ibu])\}/g, "</$1>")
      .replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2")
      .concat("\r\n\r\n"),
  );

const countCues = (vtt: string) => (vtt.match(/-->/g) ?? []).length;

const uploadSubtitle = (vtt: string, label: string) => {
  const subtitle: SocketSubtitle = { srclang: "en", label, data: vtt, default: false };
  return fetch("/api2/subs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subtitles: [subtitle] }),
  });
};

/** Admin panel (O): upload an .srt file as a subtitle track for everyone watching. */
const AddSubtitleOverlay = () => {
  const { user, admin } = useAuthStore();
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const open = () => {
    if (user?.name) setName(`English (${user.name})`);
    setShow(true);
  };
  const close = () => {
    setShow(false);
    setFile(null);
    setDragging(false);
  };

  useHotkeys({ o: () => (show ? close() : open()) }, admin);
  useHotkeys({ Escape: close }, admin && show);

  const readFile = (picked: File | undefined) => {
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith(".srt")) {
      toast.warning("Please choose an .srt file");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const vtt = convertSrtToVtt(reader.result);
      setFile({ name: picked.name, vtt, cues: countCues(vtt) });
      if (!name.trim()) setName(`${picked.name.replace(/\.srt$/i, "")} (${user?.name || "Unknown"})`);
    };
    reader.onerror = () => toast.error("Couldn't read the subtitle file");
    reader.readAsText(picked);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name.trim()) return;

    setSubmitting(true);
    try {
      const response = await uploadSubtitle(file.vtt, name.trim());
      if (!response.ok) throw new Error(`Server responded with ${response.status}`);
      toast.success("Subtitles uploaded");
      close();
      setName("");
    } catch (error) {
      console.error("Failed to upload subtitles:", error);
      toast.error("Failed to upload subtitles");
    } finally {
      setSubmitting(false);
    }
  };

  if (!admin || !show) return null;

  return (
    <Overlay>
      <Panel title="Upload subtitles" onClose={close} className="w-[min(92vw,420px)]">
        <form onSubmit={submit} className="flex flex-col gap-3 p-3">
          {/* Drop zone: click to browse, or drag an .srt onto it */}
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              readFile(e.dataTransfer.files[0]);
            }}
            className={`flex items-center gap-3 px-3 py-4 rounded-lg border border-dashed cursor-pointer transition-colors ${
              dragging
                ? "border-white/60 bg-white/10 text-white"
                : file
                  ? "border-emerald-400/40 bg-emerald-500/10"
                  : "border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10"
            }`}
          >
            {file ? (
              <>
                <FileText className="shrink-0 text-2xl text-emerald-300" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-white">{file.name}</span>
                  <span className="text-[11px] text-whiteish/60">{file.cues} lines · click to choose another</span>
                </span>
              </>
            ) : (
              <>
                <FileArrowUp className="shrink-0 text-2xl" />
                <span className="flex flex-col">
                  <span className="text-white">Choose an .srt file</span>
                  <span className="text-[11px] text-whiteish/60">or drag one here</span>
                </span>
              </>
            )}
            <input
              type="file"
              accept=".srt"
              className="hidden"
              onChange={(e) => {
                readFile(e.target.files?.[0]);
                e.target.value = ""; // allow picking the same file again
              }}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Name in subtitle menu</span>
            <input
              type="text"
              className={INPUT}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. English (Floppy)"
            />
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className={BUTTON} onClick={close}>
              Cancel
            </button>
            <button type="submit" className={BUTTON_PRIMARY} disabled={submitting || !file || !name.trim()}>
              {submitting ? "Uploading…" : "Upload"}
            </button>
          </div>
        </form>
      </Panel>
    </Overlay>
  );
};

export default AddSubtitleOverlay;
