import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";

const usernameSchema = z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9_ .-]+$/);

export const saveUsername = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({ username: usernameSchema.parse((input as { username?: string })?.username) }))
  .handler(async ({ data }) => {
    setCookie("dragx-username", data.username, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return { ok: true as const, username: getCookie("dragx-username") ?? data.username };
  });
