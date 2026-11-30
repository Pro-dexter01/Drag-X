import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Logo } from "@/components/dx";
import { checkAccessKey } from "@/lib/access.functions";
import {
  clearStoredAccessKey,
  getStoredAccessKey,
  getStoredAccessSession,
} from "@/lib/access-client";

// This component intentionally renders only the brand in normal document flow.
// Main navigation is handled exclusively by the fixed bottom navigation.
// "/calibrate" is not listed: free-trial and premium accounts have no access key, so that page
// checks access itself and shows its own locked screen.
const protectedPaths = new Set([
  "/training",
  "/tools",
  "/weapon-stats",
  "/skill-combos",
  "/name-generator",
  "/guides",
  "/huds",
]);

export function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState(() => ({
    key: getStoredAccessKey(),
    session: getStoredAccessSession(),
  }));

  const check = useQuery({
    queryKey: ["access-status", credentials.key, credentials.session],
    enabled: Boolean(credentials.key && credentials.session),
    queryFn: async () =>
      checkAccessKey({
        data: { key: credentials.key!, sessionToken: credentials.session! },
      }),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (check.data && !check.data.active) {
      clearStoredAccessKey();
      setCredentials({ key: null, session: null });
    }
  }, [check.data]);

  useEffect(() => {
    if (!protectedPaths.has(location.pathname)) return;

    if (!credentials.key || !credentials.session) {
      void navigate({ to: "/premium", replace: true });
      return;
    }

    if (!check.isPending && check.data && !check.data.active) {
      void navigate({ to: "/premium", replace: true });
    }
  }, [
    location.pathname,
    credentials.key,
    credentials.session,
    check.isPending,
    check.data,
    navigate,
  ]);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-5 sm:px-8">
      <Logo />
    </div>
  );
}
