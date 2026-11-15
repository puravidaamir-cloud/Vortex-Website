import { describe, expect, it } from "vitest";
import { computeTotals, lineTotal } from "@/lib/cart/pricing";

const settings = (taxRatePercent: string, flatShipping: string) => ({ taxRatePercent, flatShipping, currency: "IRR" }) as Parameters<typeof computeTotals>[1];

describe("cart pricing", () => {
  it("multiplies in exact decimals", () => {
    expect(lineTotal("0.10", 3).toFixed(2)).toBe("0.30"); // 0.1 * 3 in floats is 0.30000000000000004
    expect(lineTotal("12500000.00", 4).toFixed(2)).toBe("50000000.00");
  });

  it("adds tax on the subtotal and a flat shipping fee", () => {
    const { strings } = computeTotals(
      [
        { unitPrice: "1000000.00", quantity: 2 },
        { unitPrice: "250000.00", quantity: 1 },
      ],
      settings("9", "500000"),
    );
    expect(strings).toEqual({ subtotal: "2250000.00", tax: "202500.00", shipping: "500000.00", total: "2952500.00" });
  });

  it("rounds tax half-up to cents", () => {
    const { strings } = computeTotals([{ unitPrice: "0.05", quantity: 1 }], settings("10", "0"));
    expect(strings.tax).toBe("0.01"); // 0.005 rounds up
  });

  it("charges no shipping on an empty cart", () => {
    expect(computeTotals([], settings("9", "500000")).strings).toEqual({ subtotal: "0.00", tax: "0.00", shipping: "0.00", total: "0.00" });
  });
});
