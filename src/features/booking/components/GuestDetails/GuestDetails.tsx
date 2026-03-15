/**
 * GuestDetails
 *
 * Presentational fieldset group for the Name and Contact sections of the
 * GuestFormStep. Owns no state — all values, errors, and handlers are
 * passed from the parent form step.
 *
 * Covered fields:
 *   Name:    firstName, lastName
 *   Contact: email, phone, countryOfResidence
 *
 * Validation feedback is shown only for fields whose key appears in
 * `errors` AND `touched` — matching GuestFormStep's blur-first strategy.
 *
 * Covers: FR-041 (name), FR-042 (email), FR-043 (phone), FR-044 (country)
 */
import { type FC, type ChangeEvent } from "react";
import type { GuestFormData } from "../../types";
import styles from "./GuestDetails.module.scss";

// ─── Types ────────────────────────────────────────────────────────────────────

type GuestDetailField =
  | "firstName"
  | "lastName"
  | "email"
  | "phone"
  | "countryOfResidence";

export interface GuestDetailsProps {
  /**
   * Stable ID prefix from useId() in the parent — ensures aria attributes
   * match their label/input pairs across React tree renders.
   */
  fieldId: string;

  // ── Values ──────────────────────────────────────────────────────────────
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  countryOfResidence: string;

  // ── Validation state ────────────────────────────────────────────────────
  /** Error message per field; undefined = no error */
  errors: Partial<Record<GuestDetailField, string>>;
  /** Touched state per field; error is only shown when field is touched */
  touched: Partial<Record<GuestDetailField, boolean>>;

  // ── Handlers ────────────────────────────────────────────────────────────
  onChange: <K extends keyof GuestFormData>(field: K, value: GuestFormData[K]) => void;
  onBlur: (field: keyof GuestFormData) => void;

  /** Ordered country list for the country-of-residence select */
  countries: ReadonlyArray<{ code: string; label: string }>;

  className?: string;
}

// ─── Component ───────────────────────────────────────────────────────────────

const GuestDetails: FC<GuestDetailsProps> = ({
  fieldId,
  firstName,
  lastName,
  email,
  phone,
  countryOfResidence,
  errors,
  touched,
  onChange,
  onBlur,
  countries,
  className,
}) => {
  // Derive visible error: only show when the field has been touched
  const err = (field: GuestDetailField): string | undefined =>
    touched[field] ? errors[field] : undefined;

  const REQUIRED_FIELDS: ReadonlySet<GuestDetailField> = new Set([
    "firstName",
    "lastName",
    "email",
    "countryOfResidence",
  ]);

  // Shared aria/name/id/blur props for each field
  const fieldProps = (name: GuestDetailField) => ({
    name,
    id: `${fieldId}-${name}`,
    onBlur: () => onBlur(name),
    "aria-invalid": !!err(name) || undefined,
    "aria-required": REQUIRED_FIELDS.has(name) ? true : undefined,
    "aria-describedby": err(name) ? `${fieldId}-${name}-err` : undefined,
  });

  // Inline error message element
  const errMsg = (field: GuestDetailField) => {
    const msg = err(field);
    return msg ? (
      <span
        id={`${fieldId}-${field}-err`}
        className={styles.errorMsg}
        role="alert"
        aria-live="polite"
      >
        {msg}
      </span>
    ) : null;
  };

  const inputClass = (field: GuestDetailField) =>
    [styles.input, err(field) ? styles["input--error"] : null]
      .filter(Boolean)
      .join(" ");

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>

      {/* ── Name ─────────────────────────────────────────────────────────── */}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Name</legend>
        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${fieldId}-firstName`}>
              First name <span aria-hidden="true">*</span>
            </label>
            <input
              {...fieldProps("firstName")}
              type="text"
              className={inputClass("firstName")}
              value={firstName}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                onChange("firstName", e.target.value)
              }
              autoComplete="given-name"
              required
            />
            {errMsg("firstName")}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${fieldId}-lastName`}>
              Last name <span aria-hidden="true">*</span>
            </label>
            <input
              {...fieldProps("lastName")}
              type="text"
              className={inputClass("lastName")}
              value={lastName}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                onChange("lastName", e.target.value)
              }
              autoComplete="family-name"
              required
            />
            {errMsg("lastName")}
          </div>
        </div>
      </fieldset>

      {/* ── Contact ──────────────────────────────────────────────────────── */}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Contact</legend>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${fieldId}-email`}>
            Email address <span aria-hidden="true">*</span>
          </label>
          <input
            {...fieldProps("email")}
            type="email"
            className={inputClass("email")}
            value={email}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onChange("email", e.target.value)
            }
            autoComplete="email"
            required
          />
          {errMsg("email")}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${fieldId}-phone`}>
            Phone number
          </label>
          <input
            {...fieldProps("phone")}
            type="tel"
            className={inputClass("phone")}
            value={phone ?? ""}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onChange("phone", e.target.value || null)
            }
            autoComplete="tel"
          />
          {errMsg("phone")}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${fieldId}-countryOfResidence`}>
            Country of residence <span aria-hidden="true">*</span>
          </label>
          <select
            {...fieldProps("countryOfResidence")}
            className={[
              styles.select,
              err("countryOfResidence") ? styles["input--error"] : null,
            ]
              .filter(Boolean)
              .join(" ")}
            value={countryOfResidence}
            onChange={(e) => onChange("countryOfResidence", e.target.value)}
            autoComplete="country"
            required
          >
            <option value="">Select country…</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          {errMsg("countryOfResidence")}
        </div>
      </fieldset>
    </div>
  );
};

export default GuestDetails;
