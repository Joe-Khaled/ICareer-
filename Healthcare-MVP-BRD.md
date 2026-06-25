# Healthcare MVP — Business Requirements Document (BRD)

> Scope is strictly limited to the 12 documented modules. No roadmap, enterprise features,
> or out-of-scope modules are included. Derived via BRD→PRD gap analysis; all blockers resolved
> through clarification batches Q1–Q11 (plus new gaps Q5b/Q8b/Q8c/Q9b).

---

## 1. Project Overview
A patient-owned medical-history platform for an MVP. A patient registers, verifies via email OTP,
and receives a permanent QR code. A doctor registers and is approved by an admin after submitting a
medical license. At the point of care, the doctor scans the patient's QR and enters the patient's
PIN to unlock read access to the patient's medical history and to create a new, immutable medical
record. Patients may upload their own historical records during an initial window. The product is a
web application covering exactly the 12 documented modules.

## 2. Business Goal
Give patients a **portable medical history that any verified doctor can securely access at the point
of care**. Success = a verified doctor can, after scanning the patient QR and entering the patient's
PIN, view that patient's full history and add a new record; and a patient can carry their history
across doctors.

## 3. User Roles
- **Patient** — registers, verifies via OTP, holds a permanent QR and a 4-digit PIN, uploads
  historical records (within window), views own history.
- **Doctor** — registers, submits a medical license, and once admin-approved can scan patient QRs,
  unlock with the patient PIN, view history, and create records.
- **Admin** — reviews doctor license submissions and approves / rejects / returns them.
- **Dual role:** one person/account may hold **both Patient and Doctor** capabilities. Doctor
  capabilities remain locked until license approval; patient capabilities follow the patient flow.

## 4. Scope (the 12 modules — complete MVP boundary)
1. User Registration · 2. OTP Verification · 3. Identity Verification · 4. Doctor Verification ·
5. QR Code Generation · 6. Landing Page · 7. Medical History Display · 8. Historical Record Upload ·
9. Doctor QR Scan Workflow · 10. Patient Access Through PIN · 11. Medical Record Creation ·
12. Admin Approval of Doctors.

No functionality outside these modules is included.

## 5. User Flows

**A. Patient onboarding (fully gated — no access until complete)**
1. Register with email + profile basics; set a 4-digit PIN.
2. Email OTP verification — this step *is* Identity Verification (no separate document/fields).
3. On OTP success, a permanent QR is generated.
4. Account becomes active.

**B. Doctor onboarding & admin approval**
1. Register with email + profile; complete email OTP.
2. Submit medical license document → status = Pending; no clinical access while pending.
3. Admin reviews → Approve / Reject / Return-for-correction.
4. On Approve, doctor may scan QRs and access patients.

**C. Point-of-care access (QR scan + PIN)**
1. Approved doctor scans the patient's permanent QR; system resolves the patient reference.
2. Doctor enters the patient's 4-digit PIN (patient shares it).
3. Correct PIN → doctor gets read access to the patient's medical history and may create a record.
4. Wrong PIN → lockout after a few attempts → access auto-unlocks after a cooldown period.

**D. Medical history & records**
1. Patient may upload historical records (files) for **30 days from registration**; afterwards the
   patient upload option is disabled.
2. Doctors may add records at any time (no window).
3. Doctor creates a visit record (notes/diagnosis + date, optional attachment); record is immutable
   after save.
4. Medical History Display shows historical uploads + doctor-created records in one chronological
   timeline; visible to the patient and to any approved doctor via QR+PIN.

## 6. Functional Requirements
- **FR1 Registration:** Email is the unique identifier/login. Capture profile basics; patient sets a
  4-digit PIN at registration.
- **FR2 OTP:** Email OTP required at registration; account is not active until OTP passes.
- **FR3 Identity Verification:** Realized by the OTP step — no separate identity fields or manual
  review for patients.
- **FR4 Doctor Verification:** Doctor uploads a medical license document; enters Pending state.
- **FR5 QR Generation:** One permanent QR per patient, generated after OTP success; encodes only a
  secure patient reference (no medical data inside).
- **FR6 Landing Page:** A login / register screen only (no marketing content); unauthenticated users
  land here, authenticated users proceed to their role's home.
- **FR7 Medical History Display:** Unified chronological view of historical uploads + doctor records;
  read access for the patient and for approved doctors after PIN unlock.
- **FR8 Historical Record Upload:** Patient self-upload of file records, enabled only within 30 days
  of registration; doctors may upload anytime.
- **FR9 Doctor QR Scan:** Approved doctor scans QR to resolve the patient and trigger the PIN gate.
- **FR10 PIN Access:** 4-digit PIN set by patient; doctor enters it post-scan; correct PIN grants
  read + create access; lockout after a few failed attempts; auto-unlock after cooldown.
- **FR11 Medical Record Creation:** Doctor creates a record (notes/diagnosis + date, optional
  attachment); immutable after save; visible to patient immediately and to future approved doctors.
- **FR12 Admin Approval of Doctors:** Admin reviews license submissions and Approves / Rejects /
  Returns; only approved doctors gain clinical access.

## 7. Business Rules
- BR1: A patient account is inactive until email OTP succeeds; QR is issued only after OTP.
- BR2: A doctor has no clinical (scan/view/create) access until admin approval.
- BR3: The QR is permanent and one-per-patient; it carries no medical data — access is always
  gated by the patient PIN at scan time.
- BR4: Doctor access requires both a successful QR scan **and** the correct patient PIN.
- BR5: PIN is 4 numeric digits; after a few failed attempts access locks and auto-unlocks after a
  cooldown (no reset flow in MVP).
- BR6: Patient historical uploads are allowed only within 30 days of registration; doctors are
  exempt from the window.
- BR7: Doctor-created records are immutable after save (no edit/delete in MVP).
- BR8: Doctor-created records are visible to the patient and to any later approved doctor via QR+PIN.
- BR9: One person may hold both Patient and Doctor roles on a single account; the doctor capability
  is independently gated by license approval.

## 8. Assumptions
- A1: Login uses email + password; the OTP is required at registration (not necessarily every login).
- A2: Historical uploads are document files (e.g., PDF/image); structured data entry is out of scope.
- A3: A doctor visit record minimally contains notes/diagnosis + date; richer clinical fields are not
  required for MVP.
- A4: Admin is a pre-provisioned internal role (no public admin self-registration).
- A5: The patient presents/displays their QR (on device or printout) for the doctor to scan.
- A6: Lockout threshold (~3–5 attempts) and cooldown (~15–30 min) use sensible MVP defaults.
- A7: Web application only (no native mobile app in MVP scope).

## 9. Open Questions (non-blocking — defaults assumed above)
- OQ1: Exact registration fields per role (name, DOB, gender, phone, specialty) — to finalize in PRD.
- OQ2: OTP format, expiry, and resend limits.
- OQ3: Exact lockout threshold and cooldown duration (confirm A6).
- OQ4: Whether OTP is also required at each login or registration-only (confirm A1).
- OQ5: Allowed file types/size limits for historical uploads (confirm A2).
- OQ6: Field-level validation rules per form (formats, required/optional, error handling).
- OQ7: Whether a returned/rejected doctor can resubmit, and any limit on attempts.
