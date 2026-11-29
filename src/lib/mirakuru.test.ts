import { describe, expect, it } from "vitest";
import {
  expiryAfterPayment,
  orderMessage,
  parseDeviceId,
  premiumFrom,
  whatsappUrl,
} from "./mirakuru";

const now = Date.UTC(2026, 0, 1);
const day = 86_400_000;

describe("Mirakuru premium", () => {
  it("accepts only Android-style device IDs", () => {
    expect(parseDeviceId(" 9774D56D682E549C ")).toBe("9774d56d682e549c");
    expect(parseDeviceId("unknown")).toBeNull();
    expect(parseDeviceId("abc&text=1")).toBeNull();
  });

  it("writes the package price into the WhatsApp message", () => {
    const message = orderMessage({
      reference: "MK-1",
      deviceId: "9774d56d682e549c",
      planId: "DAYS_90",
    });
    expect(message).toContain("Price: ₦7,500");
    expect(decodeURIComponent(whatsappUrl(message))).toContain(
      "wa.me/2347068088755?text=Hello Admin",
    );
  });

  it("adds new time after the time still left", () => {
    const paid = [{ plan: "DAYS_30", expires_at: new Date(now + 10 * day).toISOString() }];
    expect(expiryAfterPayment("DAYS_30", paid, now)).toBe(new Date(now + 40 * day).toISOString());
    expect(expiryAfterPayment("LIFETIME", paid, now)).toBeNull();
  });

  it("ignores expired orders and keeps lifetime", () => {
    const expired = { plan: "DAYS_30", expires_at: new Date(now - day).toISOString() };
    expect(premiumFrom([expired], now).active).toBe(false);
    expect(premiumFrom([expired, { plan: "LIFETIME", expires_at: null }], now)).toEqual({
      active: true,
      plan: "LIFETIME",
      expiresAt: null,
    });
  });
});
