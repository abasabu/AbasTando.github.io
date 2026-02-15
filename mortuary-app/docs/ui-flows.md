# HMSH Mortuary App UI Flows

## Design Principles
- Mobile-first layout for low-end Android devices.
- Minimal color + icon set, high contrast, large touch targets.
- Every critical step has confirmation + audit note.
- Offline sync indicator always visible in header.

## Flow 1: Admission / Intake
1. **Login** -> role-aware dashboard.
2. Tap **New Intake**.
3. Fill required fields (gender, death date/time, kin/contact, referral).
4. System previews generated `mortuary_case_id` + `tag_id`.
5. Submit -> success screen shows printable tag and initial chain event.
6. Optional: attach photos/docs.

## Flow 2: Move to Storage
1. From case detail, tap **Assign Location**.
2. Select room/refrigerator/rack/slot from available list.
3. Enter reason for movement.
4. Capture performer signature and optional approver signature.
5. Confirm -> chain-of-custody event logged + occupancy updated.

## Flow 3: Release / Discharge
1. Open active case -> **Release**.
2. Checklist gate:
   - identity docs complete
   - payment status settled or authorized waiver
   - dual authorization present
3. Enter recipient details + relationship + ID metadata.
4. Capture release signatures.
5. Submit -> release certificate + gate pass (print/export logged).

## Flow 4: Billing & Receipts
1. Billing officer opens case -> **Generate Invoice**.
2. Auto line items populated (days in storage + services).
3. Apply discount/waiver (with reason and role check).
4. Record payment method + reference.
5. Receipt generated with immutable number and print tracking.

## Flow 5: Audit & Admin
1. Compliance auditor opens **Audit Logs** page.
2. Filters by date, user, entity, action.
3. Drill into row to compare before/after JSON.
4. Admin modifies role permissions via matrix view.
5. Save triggers forced reason entry and audit record.

## Core Screens
- Login
- Dashboard (KPIs + sync state)
- Cases list + filters
- Intake form
- Case details timeline
- Storage occupancy map
- Release wizard
- Billing + receipts
- Audit log explorer
- User/role management

## Front-end State Model (Minimal)
- `auth`: token, user, permissions
- `sync`: online flag, pendingQueueCount, lastSyncAt
- `cases`: cached list/details keyed by `caseId`
- `billing`: invoice drafts and payment events
- `ui`: toasts/modals/loading states
