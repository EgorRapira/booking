/**
 * Unit tests for utils/validation.ts
 *
 * Covers: validateFirstName, validateLastName, validateEmail, validatePhone,
 *         validateCountryOfResidence, validateField (dispatch), validateGuestForm,
 *         isFormValid, firstErrorField
 */
import { describe, it, expect } from "vitest";
import {
  validateFirstName,
  validateLastName,
  validateEmail,
  validatePhone,
  validateCountryOfResidence,
  validateField,
  validateGuestForm,
  isFormValid,
  firstErrorField,
} from "./validation";
import type { GuestFormData } from "../types";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const validForm: GuestFormData = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  phone: null,
  countryOfResidence: "GB",
  estimatedArrivalSlot: null,
  specialRequests: null,
  requiresInvoice: false,
  invoiceDetails: null,
  loyaltyMemberNumber: null,
};

// ── validateFirstName ─────────────────────────────────────────────────────────

describe("validateFirstName", () => {
  it("returns null for a valid name", () => {
    expect(validateFirstName("Ada")).toBeNull();
  });

  it("requires at least 2 characters", () => {
    expect(validateFirstName("A")).not.toBeNull();
  });

  it("rejects empty string", () => {
    expect(validateFirstName("")).not.toBeNull();
  });

  it("rejects whitespace-only string", () => {
    expect(validateFirstName("   ")).not.toBeNull();
  });

  it("accepts a name that is exactly 2 characters", () => {
    expect(validateFirstName("Jo")).toBeNull();
  });

  it("trims before checking length", () => {
    // " A " has 1 trimmed character → should fail
    expect(validateFirstName(" A ")).not.toBeNull();
  });
});

// ── validateLastName ──────────────────────────────────────────────────────────

describe("validateLastName", () => {
  it("returns null for a valid name", () => {
    expect(validateLastName("Lovelace")).toBeNull();
  });

  it("rejects empty string", () => {
    expect(validateLastName("")).not.toBeNull();
  });

  it("rejects single character after trim", () => {
    expect(validateLastName("X")).not.toBeNull();
  });
});

// ── validateEmail ─────────────────────────────────────────────────────────────

describe("validateEmail", () => {
  it("returns null for a valid email", () => {
    expect(validateEmail("ada@example.com")).toBeNull();
  });

  it("rejects empty string", () => {
    expect(validateEmail("")).not.toBeNull();
  });

  it("rejects missing @ symbol", () => {
    expect(validateEmail("adaexample.com")).not.toBeNull();
  });

  it("rejects missing domain part", () => {
    expect(validateEmail("ada@")).not.toBeNull();
  });

  it("rejects TLD shorter than 2 characters", () => {
    expect(validateEmail("ada@example.c")).not.toBeNull();
  });

  it("accepts subdomains", () => {
    expect(validateEmail("ada@mail.example.co.uk")).toBeNull();
  });

  it("rejects addresses with spaces", () => {
    expect(validateEmail("ada @example.com")).not.toBeNull();
  });

  it("produces a descriptive (non-generic) error message", () => {
    const err = validateEmail("bad");
    expect(err).not.toBeNull();
    // Message should mention "email", not a generic "invalid input"
    expect(err!.toLowerCase()).toContain("email");
  });
});

// ── validatePhone ─────────────────────────────────────────────────────────────

describe("validatePhone", () => {
  it("returns null when phone is null (optional field)", () => {
    expect(validatePhone(null)).toBeNull();
  });

  it("returns null for a valid international number", () => {
    expect(validatePhone("+44 7700 900000")).toBeNull();
  });

  it("returns null for a number with dashes and parens", () => {
    expect(validatePhone("(020) 7946-0000")).toBeNull();
  });

  it("rejects a number with fewer than 7 digits", () => {
    expect(validatePhone("12345")).not.toBeNull();
  });

  it("rejects non-digit characters other than allowed separators", () => {
    expect(validatePhone("0800 CALL ME")).not.toBeNull();
  });

  it("accepts exactly 7 digits", () => {
    expect(validatePhone("1234567")).toBeNull();
  });
});

// ── validateCountryOfResidence ────────────────────────────────────────────────

describe("validateCountryOfResidence", () => {
  it("returns null for a non-empty value", () => {
    expect(validateCountryOfResidence("GB")).toBeNull();
  });

  it("rejects empty string", () => {
    expect(validateCountryOfResidence("")).not.toBeNull();
  });
});

// ── validateField ─────────────────────────────────────────────────────────────

describe("validateField", () => {
  it("dispatches to the correct validator for 'firstName'", () => {
    expect(validateField("firstName", "")).not.toBeNull();
    expect(validateField("firstName", "Ada")).toBeNull();
  });

  it("dispatches to the correct validator for 'email'", () => {
    expect(validateField("email", "not-an-email")).not.toBeNull();
    expect(validateField("email", "ok@example.com")).toBeNull();
  });

  it("returns null for fields without a registered validator (e.g. estimatedArrivalSlot)", () => {
    expect(validateField("estimatedArrivalSlot", null)).toBeNull();
  });

  it("returns null for unregistered field 'specialRequests'", () => {
    expect(validateField("specialRequests", "Some text")).toBeNull();
  });
});

// ── validateGuestForm ─────────────────────────────────────────────────────────

describe("validateGuestForm", () => {
  it("returns an empty object for a valid form", () => {
    expect(validateGuestForm(validForm)).toEqual({});
  });

  it("flags missing firstName", () => {
    const errors = validateGuestForm({ ...validForm, firstName: "" });
    expect(errors.firstName).toBeTruthy();
  });

  it("flags missing lastName", () => {
    const errors = validateGuestForm({ ...validForm, lastName: "" });
    expect(errors.lastName).toBeTruthy();
  });

  it("flags missing email", () => {
    const errors = validateGuestForm({ ...validForm, email: "" });
    expect(errors.email).toBeTruthy();
  });

  it("does not flag phone when null (optional)", () => {
    const errors = validateGuestForm({ ...validForm, phone: null });
    expect(errors.phone).toBeUndefined();
  });

  it("flags phone when present and invalid", () => {
    const errors = validateGuestForm({ ...validForm, phone: "abc" });
    expect(errors.phone).toBeTruthy();
  });

  it("flags missing countryOfResidence", () => {
    const errors = validateGuestForm({ ...validForm, countryOfResidence: "" });
    expect(errors.countryOfResidence).toBeTruthy();
  });

  it("returns multiple errors when multiple fields are invalid", () => {
    const badForm: GuestFormData = {
      ...validForm,
      firstName: "",
      lastName: "",
      email: "bad",
    };
    const errors = validateGuestForm(badForm);
    expect(Object.keys(errors).length).toBeGreaterThanOrEqual(3);
  });

  describe("invoice sub-form (requiresInvoice: true)", () => {
    const invoiceBase: GuestFormData = {
      ...validForm,
      requiresInvoice: true,
      invoiceDetails: {
        companyName: "ACME Ltd",
        vatNumber: "GB123456789",
        addressLine1: "1 Example Street",
        addressLine2: null,
        city: "London",
        postalCode: "EC1A 1BB",
        country: "GB",
      },
    };

    it("passes when requiresInvoice is true and all invoice fields present", () => {
      expect(validateGuestForm(invoiceBase)).toEqual({});
    });

    it("flags invoiceDetails when requiresInvoice is true but details are null", () => {
      const errors = validateGuestForm({ ...invoiceBase, invoiceDetails: null });
      expect(errors.invoiceDetails).toBeTruthy();
    });

    it("flags invoiceDetails when companyName is empty", () => {
      const errors = validateGuestForm({
        ...invoiceBase,
        invoiceDetails: { ...invoiceBase.invoiceDetails!, companyName: "" },
      });
      expect(errors.invoiceDetails).toBeTruthy();
    });

    it("does NOT flag invoice when requiresInvoice is false, even with null details", () => {
      const errors = validateGuestForm({
        ...validForm,
        requiresInvoice: false,
        invoiceDetails: null,
      });
      expect(errors.invoiceDetails).toBeUndefined();
    });
  });
});

// ── isFormValid ───────────────────────────────────────────────────────────────

describe("isFormValid", () => {
  it("returns true for an empty error object", () => {
    expect(isFormValid({})).toBe(true);
  });

  it("returns false when any error key is present", () => {
    expect(isFormValid({ firstName: "First name is required." })).toBe(false);
  });

  it("returns false with multiple errors", () => {
    expect(
      isFormValid({ firstName: "Required.", email: "Invalid." })
    ).toBe(false);
  });
});

// ── firstErrorField ───────────────────────────────────────────────────────────

describe("firstErrorField", () => {
  it("returns null when no errors present", () => {
    expect(firstErrorField({})).toBeNull();
  });

  it("returns the topmost field in document order", () => {
    // firstName appears before email in the form
    expect(
      firstErrorField({ firstName: "Required.", email: "Invalid." })
    ).toBe("firstName");
  });

  it("returns 'email' when only email has an error", () => {
    expect(firstErrorField({ email: "Invalid." })).toBe("email");
  });

  it("returns 'invoiceDetails' as the last field", () => {
    expect(firstErrorField({ invoiceDetails: "Required." })).toBe(
      "invoiceDetails"
    );
  });

  it("prefers 'firstName' over 'invoiceDetails' when both are present", () => {
    expect(
      firstErrorField({
        invoiceDetails: "Required.",
        firstName: "Required.",
      })
    ).toBe("firstName");
  });
});
