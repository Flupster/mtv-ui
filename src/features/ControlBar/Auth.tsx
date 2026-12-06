import { DiscordLogo } from "@phosphor-icons/react";
import { socket } from "@/lib/socket";
import useAuthStore from "@/features/Auth/authStore";
import { useEffect, useState } from "react";
import useAnalyticsStore from "@/features/Analytics/analyticsStore";
import { logger } from "@/lib/log";

const log = logger("auth");

const Auth = () => {
  const { user, updateAuthStore } = useAuthStore();
  const [gotData, setGotData] = useState(false);
  const { updateAnalyticsStore } = useAnalyticsStore();

  useEffect(() => {
    const onConnect = () => {
      socket.emit("session", (session) => {
        setGotData(true);

        if (!session.user) {
          updateAuthStore("admin", session.admin);
          updateAuthStore("user", null);
          updateAnalyticsStore("user", "-");
          return log.info("Not signed in", { admin: session.admin });
        }

        updateAuthStore("admin", session.admin);
        updateAuthStore("user", session.user);
        updateAnalyticsStore("user", session.user.name);

        log.info("Signed in", { name: session.user.name, admin: session.admin });
      });
    };

    socket.on("connect", onConnect);

    return () => {
      socket.off("connect", onConnect);
    };
  }, []);

  const onClick = () => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = "/session/signin/discord";
    document.body.appendChild(form);
    form.submit();
  };

  if (user || !gotData) return;

  return (
    <div className="cursor-pointer" onClick={onClick}>
      <DiscordLogo weight="fill" />
    </div>
  );
};

export default Auth;
