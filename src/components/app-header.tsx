import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Logo } from "@/components/dx";
import { getOwnerAccessStatus } from "@/lib/owner-access.functions";
import { checkAccessKey } from "@/lib/access.functions";
import { clearStoredAccessKey, getStoredAccessKey, getStoredAccessSession } from "@/lib/access-client";

// This component intentionally renders only the brand in normal document flow.
// Main navigation is handled exclusively by the fixed bottom navigation.
const protectedPaths = new Set([
  "/calibrate", "/training", "/tools", "/weapon-stats", "/skill-combos",
  "/name-generator", "/guides", "/huds",
]);

export function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [usernameLoaded, setUsernameLoaded] = useState(false);
  const getOwnerStatus = useServerFn(getOwnerAccessStatus);
  const [ownerVerified, setOwnerVerified] = useState(false);
  const [ownerCheckedFor, setOwnerCheckedFor] = useState<string | null>(null);

  useEffect(() => {
    try { setUsername(window.localStorage.getItem("dragx.username") ?? ""); }
    catch { setUsername(""); }
    setUsernameLoaded(true);
  }, [location.pathname]);

  const [credentials, setCredentials] = useState(() => ({
    key: getStoredAccessKey(),
    session: getStoredAccessSession(),
  }));
  const check = useQuery({
    queryKey: ["access-status", credentials.key, credentials.session],
    enabled: Boolean(credentials.key && credentials.session),
    queryFn: async () => checkAccessKey({
      data: { key: credentials.key!, sessionToken: credentials.session! },
    }),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  const unlocked = check.data?.active === true || ownerVerified;

  useEffect(() => {
    let active = true;
    if (username.trim().toLowerCase() !== "emrys10") {
      setOwnerVerified(false);
      setOwnerCheckedFor(username);
      return () => { active = false; };
    }
    void getOwnerStatus({}).then(status => {
      if (active) {
        setOwnerVerified(status.isOwner === true);
        setOwnerCheckedFor(username);
      }
    }).catch(() => {
      if (active) {
        setOwnerVerified(false);
        setOwnerCheckedFor(username);
      }
    });
    return () => { active = false; };
  }, [username, getOwnerStatus]);

  useEffect(() => {
    if (check.data && !check.data.active) {
      clearStoredAccessKey();
      setCredentials({ key: null, session: null });
    }
  }, [check.data]);

  useEffect(() => {
    if (!protectedPaths.has(location.pathname) || !usernameLoaded) return;
    if (username.trim().toLowerCase() === "emrys10" && ownerCheckedFor !== username) return;
    if (!unlocked && (!credentials.key || !credentials.session)) {
      void navigate({ to: "/premium", replace: true });
      return;
    }
    if (!unlocked && !check.isPending && check.data && !check.data.active) {
      void navigate({ to: "/premium", replace: true });
    }
  }, [
    location.pathname, username, usernameLoaded, ownerCheckedFor, unlocked,
    credentials.key, credentials.session, check.isPending, check.data, navigate,
  ]);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-5 sm:px-8">
      <Logo />
    </div>
  );
}
