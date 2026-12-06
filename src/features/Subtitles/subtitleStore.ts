import { create } from "zustand";
import { socket } from "@/lib/socket";

type SubtitleStore = {
  subtitles: Subtitle[];
  addSubtitle: (subtitle: Subtitle) => void;
  /** Replace every track, e.g. with the full list the server sends. */
  setSubtitles: (subtitles: Subtitle[]) => void;
  removeSubtitle: (src: string) => void;
  setEnabled: (src: string | null) => void;
  clearSubtitles: () => void;
};

// Each track's src is a blob URL we created; free it once the track is gone.
const revoke = (subs: Subtitle[]) => subs.forEach((sub) => URL.revokeObjectURL(sub.src));

export const useSubtitleStore = create<SubtitleStore>()((set, get) => ({
  subtitles: [],

  addSubtitle: (subtitle) => set((s) => ({ subtitles: [...s.subtitles, subtitle] })),

  setSubtitles: (subtitles) => {
    revoke(get().subtitles);
    set({ subtitles });
  },

  removeSubtitle: (src) => {
    revoke(get().subtitles.filter((sub) => sub.src === src));
    set((s) => ({ subtitles: s.subtitles.filter((sub) => sub.src !== src) }));
  },

  clearSubtitles: () => get().setSubtitles([]),

  // Flag only the track with this src as enabled (null: none).
  setEnabled: (src) =>
    set((s) => ({
      subtitles: s.subtitles.map((sub) => ({ ...sub, enabled: sub.src === src })),
    })),
}));

const toSubtitle = (subtitle: SocketSubtitle): Subtitle => ({
  available: subtitle.srclang.toLowerCase().startsWith("en"),
  enabled: false,
  src: URL.createObjectURL(new Blob([subtitle.data], { type: "text/vtt" })),
  lang: subtitle.srclang,
  label: subtitle.label,
});

// The full list replaces what we have, so a resend (e.g. after a reconnect) doesn't duplicate tracks.
const onSubtitlesReceived = (subs: SocketSubtitle[]) => useSubtitleStore.getState().setSubtitles(subs.map(toSubtitle));

const onSubtitleReceived = (subtitle: SocketSubtitle) => useSubtitleStore.getState().addSubtitle(toSubtitle(subtitle));

socket.on("subs", onSubtitlesReceived);
socket.on("sub", onSubtitleReceived);
socket.on("clear-subs", () => useSubtitleStore.getState().clearSubtitles());
socket.emit("subs", onSubtitlesReceived);

export default useSubtitleStore;
