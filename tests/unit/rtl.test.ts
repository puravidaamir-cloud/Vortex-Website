import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/pdf/format";
import { rtlChunks } from "@/lib/pdf/text";

describe("rtlChunks (Farsi text in PDFs)", () => {
  it("keeps text without Persian as one left-to-right piece", () => {
    expect(rtlChunks("+98 21 5555 0101")).toEqual(["+98 21 5555 0101"]);
    expect(rtlChunks("VX-CV-1001")).toEqual(["VX-CV-1001"]);
  });

  it("splits Persian into words and keeps Latin runs together", () => {
    const chunks = rtlChunks("سرپلوس پژو Peugeot 405 جلو");
    expect(chunks).toEqual(["سرپلوس", "پژو", "Peugeot 405", "جلو"]);
  });

  it("strips bidi control characters, which render as boxes", () => {
    expect(rtlChunks("‏سفارش‎ VX‎")).toEqual(["سفارش", "VX"]);
  });
});

describe("formatMoney", () => {
  it("writes rials with Persian digits in Farsi and IRR in English", () => {
    expect(formatMoney("fa", "12500000.00", "IRR")).toBe("۱۲٬۵۰۰٬۰۰۰ ریال");
    expect(formatMoney("en", "12500000.00", "IRR")).toBe("12,500,000 IRR");
  });
});

describe("rtlChunks edge cases", () => {
  it("leaves numbers after Persian words in the Persian flow", () => {
    expect(rtlChunks("پژو 405 جلو")).toEqual(["پژو", "405", "جلو"]);
  });

  it("does not pull punctuation between Latin and Persian into the Latin run", () => {
    expect(rtlChunks("Peugeot - جلو")).toEqual(["Peugeot", "-", "جلو"]);
  });
});
