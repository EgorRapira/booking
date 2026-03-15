/**
 * Guest form validation utilities.
 *
 * Rules from UX-Research.md § 7.9 and PRD FR-043–FR-048:
 *  - Validate on blur (single field). Call validateField() per field.
 *  - Validate all fields on submit. Call validateGuestForm() before mutation.
 *  - Never validate on keystroke (exception: email after "@" is typed — not handled here,
 *    that logic lives in the component).
 *  - Error messages are descriptive ("Enter a valid email address"),
 *    never generic ("Invalid input").
 *  - Field values are NEVER cleared on error.
 *  - Zero React dependencies — pure functions, safe to test in isolation.
 *
 * Covers: FR-043, FR-044, FR-045, FR-046, FR-047, FR-048
 */
import type { GuestFormData, GuestFormErrors, InvoiceDetails } from "../types";

// ─── Individual field validators ──────────────────────────────────────────────
// Each returns a string error message, or null when valid.

export function validateFirstName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "First name is required.";
  if (trimmed.length < 2) return "First name must be at least 2 characters.";
  return null;
}

export function validateLastName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Last name is required.";
  if (trimmed.length < 2) return "Last name must be at least 2 characters.";
  return null;
}

/**
 * RFC 5322 simplified pattern.
 * Intentionally permissive — server performs the authoritative check.
 */
export function validateEmail(value: string): string | null {
  if (!value.trim()) return "Email address is required.";
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!pattern.test(value.trim())) return "Enter a valid email address.";
  return null;
}

/** Phone is optional in MVP (FR-044). Validates format only when a value is present. */
export function validatePhone(value: string | null): string | null {
  if (!value) return null;
  const digits = value.replace(/[\s\-()+]/g, "");
  if (digits.length < 7) return "Enter a valid phone number.";
  if (!/^\d+$/.test(digits)) return "Phone number may only contain digits, spaces, +, - and ().";
  return null;
}

export function validateCountryOfResidence(value: string): string | null {
  if (!value) return "Country of residence is required.";
  return null;
}

// ─── Invoice sub-form validators ──────────────────────────────────────────────

function validateInvoiceDetails(details: InvoiceDetails | null): string | null {
  if (!details) return "Invoice details are required when requesting an invoice.";
  if (!details.companyName.trim()) return "Company name is required.";
  if (!details.vatNumber.trim()) return "VAT number is required.";
  if (!details.addressLine1.trim()) return "Billing address is required.";
  if (!details.city.trim()) return "City is required.";
  if (!details.postalCode.trim()) return "Postal code is required.";
  if (!details.country) return "Country is required for the invoice.";
  return null;
}

// ─── Field dispatch map ───────────────────────────────────────────────────────

type FieldValidator = (value: GuestFormData[keyof GuestFormData]) => string | null;

/**
 * Maps each GuestFormData key to its validator.
 * Fields absent from this map are treated as always valid.
 */
const VALIDATORS: Partial<Record<keyof GuestFormData, FieldValidator>> = {
  firstName: (v) => validateFirstName(v as string),
  lastName:  (v) => validateLastName(v as string),
  email:     (v) => validateEmail(v as string),
  phone:     (v) => validatePhone(v as string | null),
  countryOfResidence: (v) => validateCountryOfResidence(v as string),
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Validates a single form field on blur.
 * Returns null if the field has no registered validator (treated as valid).
 *
 * Usage: call in an onBlur handler; write the result to store.guestFormErrors[field].
 */
export function validateField(
  field: keyof GuestFormData,
  value: GuestFormData[keyof GuestFormData]
): string | null {
  const validator = VALIDATORS[field];
  return validator ? validator(value) : null;
}

/**
 * Validates the entire GuestFormData on submit.
 * Returns a GuestFormErrors map — empty object means the form is valid.
 *
 * Covers: FR-043 (required fields), FR-044 (optional fields not blocked),
 *         FR-049 (invoice sub-form when requiresInvoice is true)
 */
export function validateGuestForm(form: GuestFormData): GuestFormErrors {
  const errors: GuestFormErrors = {};

  for (const key of Object.keys(VALIDATORS) as Array<keyof GuestFormData>) {
    const validator = VALIDATORS[key];
    if (!validator) continue;
    const error = validator(form[key]);
    if (error) errors[key] = error;
  }

  // Cross-field: invoice details required when the invoice checkbox is checked (FR-049)
  if (form.requiresInvoice) {
    const invoiceError = validateInvoiceDetails(form.invoiceDetails);
    if (invoiceError) errors.invoiceDetails = invoiceError;
  }

  return errors;
}

/**
 * Returns true when GuestFormErrors contains no entries.
 * Use before enabling the submit mutation.
 */
export function isFormValid(errors: GuestFormErrors): boolean {
  return Object.keys(errors).length === 0;
}

/**
 * Returns the DOM id of the first invalid field in document order.
 * Used by GuestFormStep to scroll + focus the first error (FR-046).
 *
 * Field order must match the visual top-to-bottom order of the form.
 */
const FIELD_ORDER: ReadonlyArray<keyof GuestFormData> = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "countryOfResidence",
  "estimatedArrivalSlot",
  "specialRequests",
  "invoiceDetails",
  "loyaltyMemberNumber",
];

export function firstErrorField(errors: GuestFormErrors): keyof GuestFormData | null {
  for (const field of FIELD_ORDER) {
    if (errors[field]) return field;
  }
  return null;
}
