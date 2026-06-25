# Healthcare MVP — Product Requirements Document (PRD)

> Source: approved **Healthcare-MVP-BRD.md**. This PRD translates each business requirement (FR1–FR12)
> into product behavior: fields, states, transitions, permissions, validation, and acceptance criteria
> — then into a planning-ready execution breakdown. Scope is locked to the 12 BRD modules. No new
> modules, features, or roadmap items are introduced.

---

## 1. Requirement Framing

**What the BRD gave us (business layer):** the goal (portable, patient-owned medical history a
verified doctor can access at point of care), the roles, the gated onboarding, the QR+PIN access
model, and the core business rules.

**What this PRD adds (product layer):** for each module — required fields, system states and
transitions, role permissions, validation rules, and verifiable acceptance criteria. This is the
layer engineering plans from.

**Core product behavior (the spine):**
- Patient: `Register → email OTP (= Identity Verification) → permanent QR → Active`.
- Doctor: `Register → email OTP → submit license → Pending → (Admin) Approved → clinical access`.
- Point of care: `Approved doctor scans QR → enters patient 4-digit PIN → session unlocked → read history + create immutable record`.

**Measurable product success conditions:**
- SC1: A new patient completes `Register → OTP → QR` and reaches **Active** in one uninterrupted flow.
- SC2: An **approved** doctor can scan a valid QR, enter the correct PIN, view the patient's full
  history, and save a new record within a single session.
- SC3: An admin decision (Approve/Reject/Return) deterministically changes whether a doctor has
  clinical access.
- SC4: A patient can upload a historical record within 30 days of registration and **cannot** after.

---

## 2. Planning-ready Breakdown (per module)

Each module: **Behavior · Fields · States · Permissions · Validation · Acceptance Criteria (AC).**

### M1 — User Registration (FR1)
- **Behavior:** Patient or Doctor self-registers; patient sets a 4-digit PIN here.
- **Fields:** email (unique, required), password (required), full name (required), role = Patient /
  Doctor / Both (required); Patient: 4-digit PIN (required); Doctor: license number + specialty
  (license document uploaded in M4).
- **States:** `Unregistered → Registered(pending-OTP)`.
- **Permissions:** Public.
- **Validation:** email format + uniqueness; password meets policy; PIN exactly 4 numeric digits;
  all required fields present.
- **AC:** (a) Valid unique email + password + (patient) valid PIN → account created in `pending-OTP`
  and an OTP is dispatched. (b) Duplicate email → rejected. (c) Non-4-digit PIN → rejected.

### M2 — OTP Verification (FR2)
- **Behavior:** Email OTP sent at registration; user submits the code; success activates the next
  step (patient → Active; doctor → license submission).
- **Fields:** OTP code.
- **States:** `pending-OTP → OTP-verified`.
- **Permissions:** The owning, unverified account.
- **Validation:** code matches, not expired, resend within allowed limit (defaults — see OQ2).
- **AC:** (a) Correct code before expiry → `OTP-verified`. (b) Wrong/expired code → error, no state
  change. (c) Resend issues a fresh code and invalidates the previous one.

### M3 — Identity Verification (FR3)
- **Behavior:** Realized entirely by the M2 OTP step. No separate identity fields, screen, document,
  or manual review.
- **States:** Identity = `verified` iff OTP verified.
- **AC:** (a) A patient is considered identity-verified exactly when OTP is verified. (b) No document
  upload or admin review path exists for patient identity.

### M4 — Doctor Verification (FR4)
- **Behavior:** After OTP, doctor uploads a medical license document; account enters review.
- **Fields:** license number, license document (file), specialty (optional).
- **States:** `OTP-verified → license-Pending → {Approved | Rejected | Returned}` (decided in M12).
- **Permissions:** Doctor submits; Admin decides.
- **Validation:** license document present; allowed file type/size (default — see OQ5).
- **AC:** (a) Submitting a license moves the doctor to `Pending`. (b) While `Pending/Rejected/
  Returned`, the doctor has **no** clinical access (no scan/view/create).

### M5 — QR Code Generation (FR5)
- **Behavior:** On patient OTP success, the system generates **one permanent** QR encoding an opaque
  secure patient reference (no PHI inside).
- **Fields:** server-generated patient reference token; QR image.
- **States:** Created once; permanent (no rotation/expiry).
- **Permissions:** System generates; patient views own QR.
- **Validation:** exactly one QR per patient; generated only after OTP.
- **AC:** (a) A patient has exactly one QR, created only after OTP. (b) The QR resolves to the patient
  reference server-side. (c) The QR contains no medical data.

### M6 — Landing Page (FR6)
- **Behavior:** Login / register screen only. Unauthenticated users land here; authenticated users go
  to their role home (patient / doctor / admin).
- **Permissions:** Public.
- **Validation:** valid credentials required to authenticate.
- **AC:** (a) No marketing content. (b) Valid login routes to the correct role home. (c) Invalid login
  → error, no session.

### M7 — Medical History Display (FR7)
- **Behavior:** Unified chronological timeline combining historical uploads (M8) and doctor-created
  records (M11).
- **Permissions:** Patient views own history anytime; an approved doctor views it **only** within a
  PIN-unlocked session.
- **Validation:** entries ordered by date (newest first); both record types shown.
- **AC:** (a) Timeline shows uploads + doctor records together, date-ordered. (b) A doctor sees the
  history only after PIN unlock; access ends when the session ends.

### M8 — Historical Record Upload (FR8)
- **Behavior:** Patient self-uploads file records **only within 30 days of registration**; doctors
  may upload anytime.
- **Fields:** file (required), optional title, optional record date.
- **States:** Patient upload `enabled (<30 days)` / `disabled (≥30 days)`; doctor upload always enabled.
- **Permissions:** Patient (within window) on own record; approved doctor (within unlocked session).
- **Validation:** allowed file type/size (default — see OQ5); window check against registration time.
- **AC:** (a) Patient upload is available only within 30 days of the registration timestamp; after the
  cutoff the option is disabled. (b) Doctor upload is unaffected by the window. (c) An uploaded record
  appears in the history and is not editable afterward.

### M9 — Doctor QR Scan Workflow (FR9)
- **Behavior:** An approved doctor scans a patient QR; the system resolves the patient and presents
  the PIN prompt.
- **Permissions:** Approved doctors only.
- **Validation:** QR resolves to a valid patient; scanner is an approved doctor.
- **AC:** (a) Scanning a valid QR resolves the patient and opens the PIN prompt. (b) A non-approved
  doctor cannot scan/access. (c) An invalid/unresolvable QR → error.

### M10 — Patient Access Through PIN (FR10)
- **Behavior:** Doctor enters the patient's 4-digit PIN. Correct → session unlocked (read + create);
  wrong → increment failures; after threshold → locked; lock clears automatically after a cooldown.
- **States:** `Locked → Unlocked` (correct PIN); `Locked → PIN-locked` (after N fails) `→ Locked`
  (auto after cooldown). No manual reset in MVP.
- **Permissions:** Approved doctor on a scanned patient.
- **Validation:** 4 numeric digits; attempt counter; cooldown timer (defaults — see OQ3).
- **AC:** (a) Correct PIN unlocks the session. (b) After N (default 3–5) wrong attempts, access locks.
  (c) The lock clears automatically after the cooldown (default 15–30 min); no manual/admin reset.

### M11 — Medical Record Creation (FR11)
- **Behavior:** Within an unlocked session, the doctor creates a visit record; immutable after save.
- **Fields:** notes/diagnosis (required), record date (default = now), optional attachment;
  author-doctor and patient-reference set by the system.
- **States:** `Draft(in-session) → Saved(immutable)`.
- **Permissions:** Approved doctor in an unlocked session.
- **Validation:** notes/diagnosis present; valid date.
- **AC:** (a) A saved record is immutable (no edit/delete in MVP). (b) It is visible to the patient
  immediately. (c) It is visible to future approved doctors via QR+PIN.

### M12 — Admin Approval of Doctors (FR12)
- **Behavior:** Admin reviews a queue of `Pending` doctor submissions and decides.
- **Fields:** decision = Approve / Reject / Return; optional note.
- **States:** `Pending → {Approved | Rejected | Returned}`.
- **Permissions:** Admin only (pre-provisioned).
- **Validation:** target doctor is in `Pending`.
- **AC:** (a) Approve grants the doctor clinical access. (b) Reject/Return withholds it. (c) The state
  change is immediately reflected in the doctor's access.

---

## 3. Initial Execution Plan (dependency-ordered)

Build foundation-first; each layer depends on the one above.

- **Layer 0 — Foundation:** project scaffold, data model (users, roles, patient-ref, records,
  uploads, doctor-license, audit of state changes), auth/session.
- **Layer 1 — Identity & entry:** M1 Registration, M2 OTP, M3 Identity (= OTP), M6 Landing Page.
- **Layer 2 — Verified actors:** M5 QR Generation (patient), M4 Doctor license submission, M12 Admin
  approval.
- **Layer 3 — Access gate:** M9 QR Scan, M10 PIN access (session unlock).
- **Layer 4 — Clinical data:** M7 History Display, M8 Historical Upload, M11 Record Creation.

Rationale: nothing in Layers 3–4 is reachable until identity (L1) and verified actors + access
gating (L2–L3) exist. QR (M5) must precede scan (M9); approval (M12) must precede doctor access.

---

## 4. Ready / Partial / Blocked

| Status | Modules | Notes |
|--------|---------|-------|
| **Ready** | M1, M2, M3, M5, M6, M9, M12 | Decisions complete; only standard defaults remain. |
| **Partial** | M4, M7, M8, M10, M11 | Buildable now with documented MVP defaults; one field/limit detail each is open (OQ-tagged). |
| **Blocked** | *(none)* | No open decision blocks the data model or a core workflow. |

**Partial detail (safe to proceed with defaults):**
- M4 — file type/size (OQ5), resubmit-after-reject behavior (OQ7).
- M7 — exact per-entry display fields (OQ6).
- M8 — file type/size (OQ5); 30-day window confirmed (measured from registration).
- M10 — exact lockout threshold + cooldown (OQ3); session timeout (new OQ8).
- M11 — exact record fields beyond notes/diagnosis + date (OQ6).

---

## 5. Sprint 1 Plan

**Sprint goal:** Stand up the identity + verified-actor backbone — the spine every later module
depends on.

**In scope:** Layer 0 foundation, M1, M2, M3, M5, M6, M4 (license submission), M12 (admin approval).

**Demo / acceptance:**
- A patient registers → verifies OTP → receives a permanent QR → reaches **Active**.
- A doctor registers → verifies OTP → submits a license → lands in **Pending**.
- An admin opens the queue → Approves/Rejects → the doctor's access flag flips accordingly.

**Explicitly deferred to Sprint 2:** M9 scan, M10 PIN, M7 history, M8 upload, M11 record creation
(the point-of-care and clinical-data layers).

---

## 6. Work Breakdown (tickets)

Relative sizing: S ≈ ≤1d, M ≈ 2–3d, L ≈ 4–5d.

**Sprint 1**
- T0.1 Project scaffold + CI + base data model — **L**
- T0.2 Auth & session (email/password) — **M**
- T1.1 Registration form + validation + role selection + patient PIN capture (M1) — **M**
- T1.2 Email OTP send/verify + expiry/resend (M2, M3) — **M**
- T1.3 Landing/login page + role-home routing (M6) — **S**
- T2.1 Permanent QR generation + patient-reference token + view-own-QR (M5) — **M**
- T2.2 Doctor license submission + Pending state (M4) — **M**
- T2.3 Admin approval queue + Approve/Reject/Return + access flag (M12) — **M**

**Sprint 2**
- T3.1 Doctor QR scan → patient resolution → PIN prompt (M9) — **M**
- T3.2 PIN unlock + attempt counter + lockout + cooldown auto-unlock (M10) — **M**
- T4.1 Medical history timeline (uploads + records, date-ordered) (M7) — **M**
- T4.2 Historical upload + 30-day window enforcement (M8) — **M**
- T4.3 Immutable record creation + patient/future-doctor visibility (M11) — **M**

---

## 7. Risks

- **R1 — Weak identity assurance:** identity = OTP only (no document). Accepted for MVP; flag if
  regulatory expectations change.
- **R2 — PIN shared verbally to the doctor:** consent/security exposure; the doctor handles the
  patient's standing PIN. Accepted per BRD.
- **R3 — Immutable records, no correction path:** a wrong saved record is permanent in MVP — could
  create clinical-accuracy concerns.
- **R4 — 30-day window edge cases:** boundary/timezone handling of "30 days from registration" must be
  precise to avoid false enable/disable.
- **R5 — Cooldown-only recovery (no reset):** repeated lockouts could block legitimate access with no
  override in MVP.
- **R6 — Permanent QR, no rotation:** a leaked QR is protected only by the PIN.
- **R7 — Dual Patient+Doctor role:** permission-matrix complexity raises the chance of access bugs;
  needs explicit test coverage.

---

## 8. Open Questions

Carried from BRD (field/validation-level, non-blocking):
- OQ1 — Exact registration fields per role (name, DOB, gender, phone, specialty).
- OQ2 — OTP format, expiry, resend limits.
- OQ3 — Exact lockout threshold and cooldown duration.
- OQ4 — OTP at every login vs registration-only.
- OQ5 — Allowed file types/size for license + historical uploads.
- OQ6 — Field-level validation + exact display/record fields per form.
- OQ7 — Whether a rejected/returned doctor may resubmit, and any attempt limit.

New at PRD level:
- OQ8 — Unlocked doctor **session duration/timeout** (how long access stays open after a correct PIN).
- OQ9 — Whether a doctor-uploaded historical file (M8) is stored as an "upload" or a "record" in the
  timeline.
- OQ10 — Whether "30 days" starts at registration or at account activation (assumed: registration).

---

## 9. Submission Checklist (PRD → Engineering)

- [x] Every BRD module (M1–M12) has product behavior, fields, states, permissions, validation, and AC.
- [x] Core access model fully specified (QR scan → PIN unlock → read + immutable create).
- [x] Each module classified Ready / Partial / Blocked — **no blockers**.
- [x] Dependency-ordered execution plan and Sprint 1 scope defined.
- [x] Work breakdown with tickets and relative sizing.
- [x] Risks captured with MVP acceptance/owner notes.
- [x] Open questions are field/validation-level only (OQ1–OQ10) — none blocks the data model.
- [x] Measurable success conditions (SC1–SC4) defined for end-to-end verification.
- [ ] OQ1–OQ10 confirmed by product before/early in the relevant sprint (defaults assumed until then).
- [ ] Non-functional defaults (file limits, OTP/PIN timing) ratified.
