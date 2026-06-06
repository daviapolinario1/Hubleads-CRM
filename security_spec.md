# Firestore Security Specifications & Threat Vector Analysis

## Data Invariants

1. **User Role Integrity**: No standard user can set or modify their own role to `admin`. The `role` field must be verified or restricted.
2. **Lead Ownership**: Leads stored in Firestore are visible to any authenticated team member in the CRM, but updates should require active user status.
3. **Temporal Integrity**: All date structures must remain consistent with standard ISO formats, and core update states can never skip logic.

---

## The "Dirty Dozen" Threat Payloads

1. **Self-Role Escalation Attack**: Payload from a non-admin attempting to register as `role: 'admin'`.
2. **Poison Document ID Inject**: Injecting a 1.5MB system key as a document ID `{leadId}` to exhaust host memory and storage.
3. **Ghost Field Mutation**: Sending a lead payload containing a hidden `isVerified: true` or `shadowField` to bypass CRM validation.
4. **Referential Orphan Hack**: Creating a lead that points to a non-existent showroom or store name.
5. **PII Blanket Sweep**: Attempting a search query or read of all user coordinates without proper tenant separation.
6. **Time Warp Spoofing**: Injecting custom client-side timestamps like `createdAt: "1999-01-01"` to override CRM metrics.
7. **Cross-Tenant Lead Hijack**: Updating a lead belonging to "Premium Motors" under the session of "AutoGlow" seller without permission.
8. **Null Option Poison**: Erasing vital coordinates like `sheetName` or `status` by setting them to `null` to trigger database crashes.
9. **Spam List Overflow**: Sending lists with infinite size to exceed bounded lists on profile arrays.
10. **State-Step Shortcutting**: Moving a lead directly from status `Pendente` to `Realizada` without registering intermediate visit credentials.
11. **Anomalous Character Spray**: Injecting SQL-like or script characters (`<script>`, `UNION SELECT`) into the `name` field.
12. **System Config Poison**: Untrusted client writing to global configuration path `/config/global` to hijack spreadsheet tracking.

---

## Rules Testing Strategy

A standard Jest/Emulator test scenario validates:
- `get` operations on user profiles only succeed if requested profile corresponds to Auth ID.
- `write` operations on `/config/global` are blocked to regular non-authenticated requests.
- All lead structures are subject to structure checking.
