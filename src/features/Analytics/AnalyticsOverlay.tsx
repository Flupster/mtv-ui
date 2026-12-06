import { useState } from "react";
import AdminButtons from "./AdminButtons";
import AnalyticsTable from "./AnalyticsTable";
import Overlay from "@/components/ui/Overlay";
import useHotkeys from "@/hooks/useHotkeys";
import Panel from "@/components/ui/Panel";

const AnalyticsOverlay = () => {
  const [show, setShow] = useState(false);
  const [viewers, setViewers] = useState(0);

  useHotkeys({ a: () => setShow((prev) => !prev) });
  useHotkeys({ Escape: () => setShow(false) }, show);

  if (!show) return null;

  return (
    <Overlay>
      <Panel
        title="Analytics"
        meta={`${viewers} ${viewers === 1 ? "viewer" : "viewers"}`}
        actions={<AdminButtons />}
        onClose={() => setShow(false)}
        className="w-fit min-w-[min(96vw,720px)] max-w-[96vw] max-h-[70vh]"
      >
        <AnalyticsTable onCount={setViewers} />
      </Panel>
    </Overlay>
  );
};

export default AnalyticsOverlay;
