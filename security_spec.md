# Security Spec: Overtime System Access Control & Hardening

This specification defines the strict security invariants, adversarial testing payloads, and rules validation logic for the Overtime System.

## 1. Data Invariants

1. **Authentication & Identity**: Only authenticated users are allowed to access Firestore documents. No anonymous or unauthenticated access is permitted.
2. **Access Control (RBAC)**: Admins (`role == "admin"`) have full read, write, update, and delete access across all collections. Regular employees have restricted operations.
3. **Active Status Gate**: Non-admin users are strictly blocked from uploading or pulling any operational records (`overtimeRecords`) if their profile `active` state is `false` or if they do not exist in the `users` collection.
4. **Data Ownership**: Regular employees can only create, read, update, or delete `overtimeRecords` belonging to themselves (`userEmail` matches their authenticated lowercased email).
5. **No Self-Privilege Escalation**: Standard employees cannot create, update, or delete profiles in the `users` collection. They cannot declare themselves as admins or modify any status switches.
6. **No Timestamp Spoofing**: Critical timestamps (`createdAt`, `updatedAt`) must align with transaction realities.

---

## 2. The "Dirty Dozen" Payloads (Red Team Tests)

These payloads describe malicious calls that MUST return `PERMISSION_DENIED` at the Firestore Rule layer.

### Payload 1: Privilege Escalation (Self-Admin)
* **Goal**: A regular user tries to write a profile setting their own role to admin.
* **Target Path**: `/users/employee@gmail.com`
* **Payload**:
  ```json
  {
    "email": "employee@gmail.com",
    "name": "Malicious Employee",
    "role": "admin",
    "active": true
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

### Payload 2: Identity Spoofing (Attribute overtime to other user)
* **Goal**: An employee attempts to log a record for an administrative user to claim unworked hours on their behalf.
* **Target Path**: `/overtimeRecords/forged_record`
* **Payload**:
  ```json
  {
    "date": "2026-06-22",
    "userEmail": "admin_boss@gmail.com",
    "userName": "Boss Admin",
    "projectCode": "P-101",
    "projectName": "Secret Enterprise Projects",
    "overtimeHours": 5,
    "workDescription": "Malicious work entry under boss's email"
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

### Payload 3: Account Deactivation Bypass (Read records while inactive)
* **Goal**: A deactivated user attempts to query or read their past overtime records.
* **Target Path**: `/overtimeRecords/record_123`
* **Profile State**: `users/inactive@gmail.com` has `"active": false`.
* **Action**: `get /overtimeRecords/record_123`
* **Expected Result**: `PERMISSION_DENIED`

### Payload 4: Account Deactivation Bypass (Create records while inactive)
* **Goal**: A deactivated user attempts to create a new overtime log.
* **Target Path**: `/overtimeRecords/blocked_claim`
* **Profile State**: `users/inactive@gmail.com` has `"active": false`.
* **Payload**:
  ```json
  {
    "date": "2026-06-22",
    "userEmail": "inactive@gmail.com",
    "userName": "Inactive Worker",
    "projectCode": "P-101",
    "projectName": "Project X",
    "overtimeHours": 3,
    "workDescription": "Trying to write work logs while suspended"
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

### Payload 5: Unauthorized Cross-User Reads on Users Collection
* **Goal**: Standard employee attempts to crawl or view another worker's profile.
* **Target Path**: `/users/other_employee@gmail.com`
* **Action**: `get /users/other_employee@gmail.com`
* **Expected Result**: `PERMISSION_DENIED`

### Payload 6: Unauthorized Cross-User Reads on Overtime Records Collection
* **Goal**: Standard employee attempts to read another worker's overtime records.
* **Target Path**: `/overtimeRecords/other_employee_record`
* **Action**: `get /overtimeRecords/other_employee_record`
* **Expected Result**: `PERMISSION_DENIED`

### Payload 7: Update Hijack (Modify another user's record)
* **Goal**: Employee attempts to edit a colleague's overtime record, changing hours or project.
* **Target Path**: `/overtimeRecords/colleague_record_456`
* **Action**: `update` with modified hours.
* **Expected Result**: `PERMISSION_DENIED`

### Payload 8: Delete Hijack (Destroy another user's records)
* **Goal**: Employee attempts to maliciously delete a colleague's valid overtime records.
* **Target Path**: `/overtimeRecords/colleague_record_456`
* **Action**: `delete`
* **Expected Result**: `PERMISSION_DENIED`

### Payload 9: Denial-of-Wallet (ID Poisoning Attack)
* **Goal**: Inject a massive, long junk identifier as a document ID to crash or bloat Firestore indexing cost.
* **Target Path**: `/users/very_long_garbage_character_string_over_250_bytes_repeated_xyz...`
* **Action**: `create`
* **Expected Result**: `PERMISSION_DENIED`

### Payload 10: Value Poisoning (Invalid numeric types or durations)
* **Goal**: Create an overtime record with negative or zero hours, or invalid string format.
* **Target Path**: `/overtimeRecords/invalid_val`
* **Payload**:
  ```json
  {
    "date": "28-06-2026",
    "userEmail": "employee@gmail.com",
    "userName": "Bad Worker",
    "projectCode": "A",
    "projectName": "B",
    "overtimeHours": -100,
    "workDescription": "Hacking values"
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

### Payload 11: Non-Registered User Access Bypass
* **Goal**: A newly logged-in GMail user whose email has not been pre-registered by the admin tries to log overtime.
* **Target Path**: `/overtimeRecords/unregistered_user_record`
* **Profile State**: Document `/users/unregistered@gmail.com` does NOT exist in the collection.
* **Payload**:
  ```json
  {
    "date": "2026-06-22",
    "userEmail": "unregistered@gmail.com",
    "userName": "Unregistered Stranger",
    "projectCode": "P-101",
    "projectName": "Stranger Work",
    "overtimeHours": 4,
    "workDescription": "Sneaking into system"
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

### Payload 12: Administrative Spoofing Bypass
* **Goal**: Regular worker attempts to bypass verification logic to alter an administrative account role or system settings.
* **Target Path**: `/users/dmecenv3@gmail.com`
* **Payload**:
  ```json
  {
    "email": "dmecenv3@gmail.com",
    "name": "Spoofed Admin",
    "role": "employee",
    "active": false
  }
  ```
* **Expected Result**: `PERMISSION_DENIED`

---

## 3. Test Runner Design

The rules are validated programmatically through unit tests checking all CRUD parameters against target identities. Active constraints guarantee 100% compliance.
