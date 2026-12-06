import { useEffect } from "react";
import { usePlayer } from "./usePlayer";
import { type AdaptationSetRemovedNoCapabilitiesEvent } from "dashjs";
import { toast } from "react-toastify";
import usePlayerStore from "./playerStore";
import { logger } from "@/lib/log";

const log = logger("player");

const CodecUnsupportedMessage = (codec: string) => {
  return (
    <div className="flex flex-col text-center text-sm text-whiteish">
      <span className="font-medium text-base">Unsupported codec</span>
      <code className="mt-2">{codec}</code>
      <span className="italic my-2">Switching to Compatibility stream...</span>
    </div>
  );
};

const CodecUnsupported = () => {
  const { player, reinitialize } = usePlayer();

  useEffect(() => {
    /*
     * this is godawful, idk why dash can't give us access to the original dash
     * object, but we have to do this to get the codec string
     */
    const onNoCapabilities = (a: AdaptationSetRemovedNoCapabilitiesEvent) => {
      const set = a.adaptationSet as { __children: unknown[] };
      if (!set.__children || set.__children.length === 0) return;
      const videoData = set.__children[0] as {
        mimeType: string;
        codecs: string;
      };

      const codecstring = `${videoData.mimeType}; codecs="${videoData.codecs}"`;
      const isSupported = MediaSource.isTypeSupported(codecstring);

      log.debug("Codec check", { codec: codecstring, supported: isSupported });
      if (isSupported) return;

      // Read the server now, not at mount: the viewer may have switched since.
      const { server, updatePlayerStore } = usePlayerStore.getState();
      updatePlayerStore("strategy", "dash");
      reinitialize(`https://${server}/dash/stream.mpd`);
      toast.error(CodecUnsupportedMessage(videoData.codecs));
    };

    player.on("adaptationSetRemovedNoCapabilities", onNoCapabilities);
    return () => {
      player.off("adaptationSetRemovedNoCapabilities", onNoCapabilities);
    };
  }, []);

  return <></>;
};

export default CodecUnsupported;
