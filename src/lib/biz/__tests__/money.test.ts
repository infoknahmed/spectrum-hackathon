import { describe, it } from "node:test";
import assert from "node:assert";
import {
  rupeesString,
  formatINR,
  roundToRupee,
  roundHalfUpPaise,
  divModPositive,
  BP_PER_WHOLE,
} from "../money.ts";

describe("money.ts", () => {
  describe("rupeesString", () => {
    it("renders zero as ₹0.00", () => {
      assert.strictEqual(rupeesString(0), "₹0.00");
    });

    it("renders whole rupees with two decimals", () => {
      assert.strictEqual(rupeesString(100), "₹1.00");
      assert.strictEqual(rupeesString(6500000), "₹65000.00");
    });

    it("renders fractional paise with two decimals", () => {
      assert.strictEqual(rupeesString(12345), "₹123.45");
      assert.strictEqual(rupeesString(1234567), "₹12345.67");
    });

    it("zero-pads single-digit sub", () => {
      assert.strictEqual(rupeesString(105), "₹1.05");
      assert.strictEqual(rupeesString(110), "₹1.10");
    });

    it("rejects non-integer paise", () => {
      assert.throws(() => rupeesString(100.5));
      assert.throws(() => rupeesString(NaN));
    });

    it("non-negative input only; negative paise are treated as zero", () => {
      assert.strictEqual(rupeesString(-50), "₹0.00");
    });
  });

  describe("formatINR", () => {
    it("renders Indian grouping with no decimals", () => {
      assert.strictEqual(formatINR(0), "₹0");
      assert.strictEqual(formatINR(100), "₹1");
      assert.strictEqual(formatINR(6500000), "₹65,000");
      assert.strictEqual(formatINR(123456700), "₹12,34,567");
    });

    it("rejects non-integer paise", () => {
      assert.throws(() => formatINR(100.5));
    });
  });

  describe("roundToRupee", () => {
    it("rounds half-up to nearest hundred paise (1 rupee)", () => {
      assert.strictEqual(roundToRupee(0), 0);
      assert.strictEqual(roundToRupee(49), 0);
      assert.strictEqual(roundToRupee(50), 100);
      assert.strictEqual(roundToRupee(149), 100);
      assert.strictEqual(roundToRupee(150), 200);
      assert.strictEqual(roundToRupee(12345), 12300);
    });

    it("negative: half-up away from zero", () => {
      assert.strictEqual(roundToRupee(-50), -100);
      assert.strictEqual(roundToRupee(-150), -200);
    });

    it("already-rupee values unchanged", () => {
      assert.strictEqual(roundToRupee(100), 100);
      assert.strictEqual(roundToRupee(200), 200);
    });
  });

  describe("roundHalfUpPaise", () => {
    it("rounds fractional paise to nearest integer", () => {
      assert.strictEqual(roundHalfUpPaise(0), 0);
      assert.strictEqual(roundHalfUpPaise(0.4), 0);
      assert.strictEqual(roundHalfUpPaise(0.5), 1);
      assert.strictEqual(roundHalfUpPaise(1.5), 2);
      assert.strictEqual(roundHalfUpPaise(2.49), 2);
    });
  });

  describe("divModPositive", () => {
    it("integer division with remainder", () => {
      assert.deepStrictEqual(divModPositive(123, 100), [1, 23]);
      assert.deepStrictEqual(divModPositive(12345, 100), [123, 45]);
      assert.deepStrictEqual(divModPositive(0, 100), [0, 0]);
    });

    it("rejects non-finite or non-positive divisor", () => {
      assert.throws(() => divModPositive(100, 0));
      assert.throws(() => divModPositive(100, NaN));
    });
  });

  describe("rate constants", () => {
    it("BP_PER_WHOLE is 10000", () => {
      assert.strictEqual(BP_PER_WHOLE, 10000);
    });
  });
});
