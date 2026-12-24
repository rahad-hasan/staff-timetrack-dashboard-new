# Zapier — "Connect Zapier" (Dashboard Implementation Spec)

> **Audience:** the dashboard (client-side) AI agent / frontend engineer.
> **Backend status:** implemented 2026-12-22 (not yet deployed). Every endpoint below exists and behaves as documented; this spec was written against the backend code.
> **Companion docs:** `app_integrations_dashboard_spec.md` (base: envelope, registry, hub card) and `docs/zapier_integration.md` (engineering reference).

Provider key for the integrations registry: **`zapier`**.

---

## 1. Zapier is NOT an OAuth provider: do not clone the monday/Slack card

- **No popup, no callback, no postMessage, no `/zapier/status`.** The customer connects Zapier by **creating an API key here and pasting it into Zapier**. Zapier then calls our API with that key.
- **Keys are personal.** A key acts as the member who created it, with that member's **current** role. Admin, manager and HR keys see the whole company; employee and project-manager keys see only their own data. Payroll triggers work only for admin and HR keys.
- **Every Zapier role can create keys** (admin, manager, hr, project_manager, employee), so this surface must exist **for members too**, not only in the admin-only App Integrations tab (§4).
- **The key is shown once**, in the create and rotate responses only. The backend stores a hash; there is no endpoint that returns it again.
- **Plan-gated:** Pro, Max and Premium include Zapier; Starter does not. A lapsed trial or subscription also blocks it (§5).

---

## 2. Endpoint reference (exact contracts)

Base path `{API_URL}/api/v1/zapier`. Auth: the dashboard's normal session (same API client). Allowed roles on every route below: `admin`, `manager`, `hr`, `project_manager`, `employee` (any other account type → 403).

Success envelope `{ statusCode, success, message, data, meta }`. Error envelope from the global handler: `{ success: false, message, code?, errorMessages }` (+ `stack` outside production). **Show `message` to the user as-is**; branch on `code` where listed.

### The key object (`ZapierKey`)

```json
{
  "id": 14,
  "label": "Zapier — Sales pipeline",
  "key_preview": "stt_zk_Ab3dEf9hIjK2_…",
  "owner": { "id": 42, "name": "Ayesha Rahman", "email": "ayesha@example.com" },
  "created_at": "2026-12-22T09:00:00.000Z",
  "last_used_at": "2026-12-22T09:41:12.000Z",
  "revoked_at": null,
  "revoke_reason": null,
  "rotated_from_id": null,
  "active_zaps": 3
}
```

- `last_used_at` is written at most once every 5 minutes; render it as relative time ("used 5 min ago"), or "Never used" when `null`.
- `revoke_reason` ∈ `user` (owner revoked) | `admin` (an admin revoked a member's key) | `rotated` | `disconnect_all` | `null`.
- `active_zaps` = live REST-hook subscriptions (instant triggers) of this key. Polled triggers (time entries, check-in/out, new member) do not create subscriptions, so a key with `active_zaps: 0` may still be in use: rely on `last_used_at`.

### 2.1 `POST /keys`: create, **201**

Body `{ "label": string }` (trimmed, 1–60 chars; no other fields allowed).

```json
{ "statusCode": 201, "success": true,
  "message": "Zapier key created. Copy it now: it will not be shown again.",
  "data": { ...ZapierKey, "key": "stt_zk_Ab3dEf9hIjK2_q7…43 chars…" } }
```

Errors:

| HTTP    | `code`                                                                                                                                                          | Message (verbatim)                                                                                          | UI                                 |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 400     | —                                                                                                                                                               | `You already have 10 active Zapier keys. Revoke one before creating another.`                               | inline under the form              |
| 400     | —                                                                                                                                                               | `label: …` validation message                                                                               | inline on the field                |
| 403     | `ZAPIER_NOT_IN_PLAN`                                                                                                                                            | `Zapier is not included in your plan. An admin can upgrade under Billing.`                                  | upgrade state (§5)                 |
| 402/403 | `TRIAL_EXPIRED`, `SUBSCRIPTION_CANCELED`, `SUBSCRIPTION_PAST_DUE`, `SUBSCRIPTION_EXPIRED`, `SUBSCRIPTION_REQUIRED`, `SELECTION_REQUIRED`, `COMPANY_DEACTIVATED` | plain sentence, e.g. `Your trial has ended. An admin can choose a plan under Billing to keep using Zapier.` | blocked banner (§5)                |
| 403     | —                                                                                                                                                               | `This account type cannot use Zapier.`                                                                      | hide the surface for such accounts |

### 2.2 `GET /keys?include_revoked=true|false`: list, **200**

`data: ZapierKey[]`, newest first, at most 200. **Admin** gets every key in the company (each with `owner`); **other roles** get only their own. Default hides revoked keys; pass `include_revoked=true` for a "Show revoked" toggle. This endpoint works even when the plan lacks Zapier, so existing keys stay manageable (revocable) after a downgrade.

### 2.3 `POST /keys/:id/rotate`: rotate, **201**

The **key's owner only**, even for admins (a rotated key is shown to whoever rotates it, and it acts as its owner). Revokes the old key **and ends its instant-trigger subscriptions**, then returns a new key once:

```json
{ "statusCode": 201, "success": true,
  "message": "Zapier key rotated. Copy the new key now and reconnect Zapier with it, then turn each instant-trigger Zap off and on again so it subscribes with the new key.",
  "data": { ...ZapierKey, "rotated_from_id": 14, "key": "stt_zk_…", "instant_triggers_ended": 2 } }
```

With `instant_triggers_ended: 0` the message is the first sentence only.

Errors: 404 `API key not found` (not the caller's key, or another company's); 400 `This key is already revoked. Create a new key instead.`; 409 `This key was just revoked or rotated. Refresh the page and try again.`; plus the plan errors of §2.1.

### 2.4 `DELETE /keys/:id`: revoke one, **200**, `data: null`

The owner, or an **admin** for any key in the company. Immediate: Zapier's next call gets 401 and its webhooks stop. Error: 404 `API key not found`.

### 2.5 `DELETE /keys`: disconnect Zapier for the whole company, **admin only**, **200**

`data: { "revoked": 7 }`. Message: `Zapier disconnected: every key was revoked`. Revokes **every** member's key and ends every subscription.

### 2.6 `GET /subscriptions?include_ended=&page=&limit=`: connected zaps, **200**

`page` ≥ 1 (default 1), `limit` 1–100 (default 20). `meta: { page, limit, total, totalPages }`. Admin sees the company's, others their own.

```json
{
  "id": 55,
  "event": "task.status_changed",
  "created_at": "2026-12-22T09:05:00.000Z",
  "ended_at": null,
  "end_reason": null,
  "last_delivery_at": "2026-12-22T10:12:03.000Z",
  "last_status": 200,
  "last_error": null,
  "consecutive_failures": 0,
  "key": {
    "id": 14,
    "label": "Zapier — Sales pipeline",
    "key_preview": "stt_zk_Ab3dEf9hIjK2_…",
    "owner": { "id": 42, "name": "Ayesha Rahman" }
  }
}
```

The Zapier hook URL is never returned (it is a secret). Display labels:

| `event`               | Label                      |
| --------------------- | -------------------------- |
| `leave.requested`     | New Leave Request          |
| `leave.decided`       | Leave Approved or Rejected |
| `project.created`     | New Project                |
| `task.created`        | New Task                   |
| `task.status_changed` | Task Status Changed        |
| `payroll.generated`   | Payroll Generated          |

| `end_reason`   | Label                                    |
| -------------- | ---------------------------------------- |
| `unsubscribed` | Turned off in Zapier                     |
| `gone`         | Deleted in Zapier                        |
| `revoked`      | Key revoked                              |
| `invalid_url`  | Stopped: invalid Zapier address          |
| `failing`      | Stopped after repeated delivery failures |

Health chip for a live row: `consecutive_failures === 0` → "Healthy"; `> 0` → "Failing (n)" with `last_error` in a tooltip (`last_status` may be `null` for timeouts).

---

## 3. Flows

### 3.1 Create key → copy → connect

1. "Create Zapier key" → small dialog with **Label** (placeholder "e.g. Zapier — Sales pipeline", max 60, counter).
2. On 201 show the **one-time reveal** dialog: the full key in a monospace read-only field, **Copy** button (clipboard API; "Copied" confirmation), warning _"This key will not be shown again. Store it in Zapier now."_, and the steps: _"In Zapier, choose **Staff Time Tracker**, click **Sign in**, and paste this key."_ (link to the Zapier app's invite/public URL once it exists; leave a config constant).
3. Closing the dialog requires an explicit **"I've copied it"** click; closing by Esc or backdrop asks for confirmation. After closing, drop the key from memory and state (never cache it, never put it in React Query cache, logs or analytics).
4. Refetch `GET /keys`.

### 3.2 Rotate

Owner-only row action. Confirm copy: _"Rotate this key? The current key stops working immediately and its instant triggers are turned off. You'll get a new key to paste into Zapier (reconnect the account there)."_ → same one-time reveal dialog → refetch keys and subscriptions.

When `instant_triggers_ended > 0`, the reveal dialog adds: _"{n} instant trigger(s) were turned off. After you reconnect, turn each of those Zaps off and on again in Zapier so they subscribe with the new key."_ (Zapier does not re-subscribe a Zap when its connection is updated.) The API's `message` says the same.

### 3.3 Revoke

Row action (owner; admins on any row). Confirm copy: _"Revoke this key? Zaps using it stop immediately and Zapier will ask to reconnect."_ → `DELETE /keys/:id` → refetch keys and subscriptions.

### 3.4 Disconnect Zapier (admin)

Danger-zone button on the admin view. Confirm by typing `DISCONNECT`. Copy: _"Revokes every member's Zapier key and stops all Zaps for the whole company. Members can create new keys afterwards."_ → `DELETE /keys` → toast `Revoked {revoked} keys` → refetch.

---

## 4. Where it lives

```
Admin Settings → App Integrations → Zapier card        (admin: everything)
Profile / My settings → Connected apps → Zapier         (every Zapier role: own keys)
```

- **Hub card** (registry entry `zapier`, category "Automation"): one-liner _"Send time, attendance, leave, project and task events to thousands of apps."_ Chip: `Connected` when the company has ≥ 1 active key (`GET /keys` non-empty), else `Not connected`. No OAuth button.
- **Admin detail page**, three sections:
  1. **Your keys**: the admin's own rows (filter `owner.id === me.id`) with create, rotate and revoke.
  2. **All members' keys**: the other rows: label, owner, preview, created, last used, active zaps, **Revoke** (no rotate: owner-only).
  3. **Connected zaps**: §2.6 table with the "Show ended" toggle and pagination. Then the **Disconnect Zapier** danger zone.
- **Member surface** (profile → Connected apps): "Your keys" + "Your connected zaps", same components. Explain the scope in one line: _"Zaps you build with your key see only your own time, attendance, leave and tasks."_ Manager/HR wording: _"…see the whole company's data, like you do in the dashboard."_

---

## 5. Plan and billing states

- **Admin/manager/HR:** read `data.entitlements.limits.feature_flags.zapier` from the already-used `GET /api/v1/packages/billing/status`. `!== true` → render the upgrade state instead of the create button: _"Zapier is not included in your current plan."_ + **View plans** (to Billing). Never name plans here: which plans carry the flag is set per plan in the super-admin plan editor (Integrations → Zapier). `data.blocked === true` → blocked banner with the gate's message.
- **Employees / project managers** cannot read billing status: render the create button and, on a 402/403 from §2.1, replace the form with the returned `message`.
- **Existing keys after a downgrade or lapse** stay listed and revocable; show a banner _"Zapier is paused for your company: {message}. Your Zaps resume automatically when the plan allows Zapier again."_ (API calls and webhooks are refused while blocked; the keys themselves are not revoked.)

---

## 6. Edge cases the UI must handle

| Case                                     | Behaviour                                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 10 active keys                           | Disable "Create" with tooltip; still handle the 400 message                                                                    |
| Revoked key row (with `include_revoked`) | Greyed, badge from `revoke_reason`: "Revoked", "Revoked by admin", "Rotated", "Disconnected"; no actions                       |
| Rotate on a row just revoked elsewhere   | 409 / 400 message toast, then refetch                                                                                          |
| A member deactivated                     | Their keys stop working server-side; the admin still sees and can revoke them                                                  |
| `last_used_at` null                      | "Never used"                                                                                                                   |
| Clipboard API unavailable                | Select-all on focus + "Press Ctrl/Cmd+C" hint                                                                                  |
| 401 from these routes                    | This is the **session**, not Zapier: normal logout/refresh handling (unlike monday/Slack, there is no provider-token 401 here) |

---

## 7. Do-not list

1. No OAuth popup, callback listener or `/zapier/status` call: they do not exist.
2. Never store, log, prefill or re-display a key after its reveal dialog closes; never put it in a URL.
3. Do not offer **Rotate** on someone else's key (backend returns 404).
4. Do not gate the member surface on admin role: every Zapier role may create keys.
5. Do not show hook URLs or try to build "edit zap" UI: zaps are edited in Zapier.
6. Do not compute "connected" from `active_zaps` alone: polled triggers never create subscriptions.

---

## 8. Acceptance checklist

- [ ] Admin: create key → reveal once → copy → list shows preview, not the key.
- [ ] Member (employee): sees only own keys and zaps; can create, rotate, revoke own key.
- [ ] Admin revokes a member's key → row shows "Revoked by admin" with `include_revoked`.
- [ ] Rotate → new reveal; old row shows "Rotated"; its zaps move to ended with "Key revoked".
- [ ] Disconnect Zapier → all keys revoked, toast with count.
- [ ] Starter company admin → upgrade state; employee on Starter → plan message after clicking create.
- [ ] Connected-zaps table pages, toggles ended rows, and shows the failing chip with `last_error`.
