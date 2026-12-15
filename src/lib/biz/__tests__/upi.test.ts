import { describe, it } from "node:test";
import assert from "node:assert";
import { buildUpiLink, upiAmountPlain } from "../upi.ts";

describe("upi.ts — buildUpiLink", () => {
  it("builds a valid upi:// pay link", () => {
    const link = buildUpiLink({ vpa: "aarav@oksbi", name: "Aarav Kapoor", paise: 12345 });
    assert.ok(link.startsWith("upi://pay?"));
    assert.ok(link.includes("pa=aarav%40oksbi"));
    assert.ok(link.includes("pn=Aarav%20Kapoor"));
    assert.ok(link.includes("am=123.45"));
    assert.ok(link.includes("cu=INR"));
    assert.ok(!link.includes("%E2%82%AC"));
  });

  it("amount uses rupeesString plain (two decimals)", () => {
    const link = buildUpiLink({ vpa: "x@y", name: "X", paise: 100 });
    assert.ok(link.includes("am=1.00"));
    const link2 = buildUpiLink({ vpa: "x@y", name: "X", paise: 100000 });
    assert.ok(link2.includes("am=1000.00"));
  });

  it("name and note are percent-encoded", () => {
    const link = buildUpiLink({
      vpa: "x@y",
      name: "A & B",
      paise: 100,
      note: "Invoice #1/26",
    });
    assert.ok(link.includes("pn=A%20%26%20B"));
    assert.ok(link.includes("tn=Invoice%20%231%2F26"));
  });

  it("omits tn when note is empty/undefined", () => {
    const link = buildUpiLink({ vpa: "x@y", name: "X", paise: 100 });
    assert.ok(!link.includes("tn="));
    const link2 = buildUpiLink({ vpa: "x@y", name: "X", paise: 100, note: "" });
    assert.ok(!link2.includes("tn="));
  });

  it("rejects zero paise", () => {
    assert.throws(() => buildUpiLink({ vpa: "x@y", name: "X", paise: 0 }), /positive integer/);
  });

  it("rejects negative paise", () => {
    assert.throws(() => buildUpiLink({ vpa: "x@y", name: "X", paise: -100 }), /positive integer/);
  });

  it("rejects float paise", () => {
    assert.throws(() => buildUpiLink({ vpa: "x@y", name: "X", paise: 100.5 }));
  });

  it("rejects malformed VPA (no @)", () => {
    assert.throws(() => buildUpiLink({ vpa: "okpay", name: "X", paise: 100 }), /malformed VPA/);
  });

  it("rejects VPA with multiple @", () => {
    assert.throws(() => buildUpiLink({ vpa: "a@b@c", name: "X", paise: 100 }), /malformed VPA/);
  });

  it("rejects VPA starting or ending with @", () => {
    assert.throws(() => buildUpiLink({ vpa: "@bank", name: "X", paise: 100 }), /malformed VPA/);
    assert.throws(() => buildUpiLink({ vpa: "bank@", name: "X", paise: 100 }), /malformed VPA/);
  });

  it("rejects empty name", () => {
    assert.throws(() => buildUpiLink({ vpa: "x@y", name: "  ", paise: 100 }), /non-empty string/);
  });

  it("strips leading/trailing whitespace from VPA and name", () => {
    const link = buildUpiLink({ vpa: "  aarav@oksbi  ", name: "  Aarav Kapoor  ", paise: 100 });
    assert.ok(link.includes("pa=aarav%40oksbi"));
    assert.ok(link.includes("pn=Aarav%20Kapoor"));
  });
});

describe("upi.ts — upiAmountPlain", () => {
  it("returns two-decimal numeric string", () => {
    assert.strictEqual(upiAmountPlain(100), "1.00");
    assert.strictEqual(upiAmountPlain(12345), "123.45");
    assert.strictEqual(upiAmountPlain(0), "0.00");
  });

  it("rejects non-positive via fallback to 0.00", () => {
    assert.strictEqual(upiAmountPlain(-100), "0.00");
    assert.strictEqual(upiAmountPlain(100.5), "0.00");
  });
});
