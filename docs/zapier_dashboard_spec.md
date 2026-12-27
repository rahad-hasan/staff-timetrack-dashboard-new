# Zapier — "Connect Zapier" (dashboard spec)

> **Audience:** dashboard engineers. **Status:** built 2026-12-22 with API keys, replaced by sign-in (OAuth) on 2026-12-27, not deployed yet.
> **Companion docs (API repo):** `docs/zapier_integration.md` (engineering reference, deploy steps), `docs/zapier_oauth_plan.md` (design).

## 1. How connecting works

Zapier signs in to **us**, the opposite direction from monday or Slack. There is no popup, callback or status endpoint of ours.

1. The member clicks **Connect to Zapier** in our settings. It opens the Zapier app page (`NEXT_PUBLIC_ZAPIER_APP_URL`, read at build time; unset = no button).
2. In Zapier they click **Sign in**. Zapier opens our consent page, `/integrations/zapier/authorize?…`.
3. Signed out? The middleware sends them to `/auth/login?next=…` and sign-in returns here.
4. They click **Allow** (or Cancel) and go back to Zapier, connected.

A connection acts as the member who made it, with their **current** role. Admin, manager and HR see the whole company; employees and project managers only their own data; payroll triggers are admin and HR only.

## 2. Consent page

`src/app/integrations/zapier/authorize/page.tsx` + `ZapierConsent.tsx`, outside `(main_layout)`.

- Reads `GET /api/v1/zapier/oauth/authorize` with Zapier's query unchanged → `{ user: { name, email, role }, company: { name }, deny_url }`. Allow = `POST` the same values → `{ redirect_to }`.
- **Any refusal shows the message and links nowhere.** Until the API accepts the request, its redirect address is untrusted.
- Allow checks again that the session still belongs to the account shown: another tab may have signed someone else in.
- `next.config.ts` sets `frame-ancestors 'none'`, `X-Frame-Options` and `Referrer-Policy` on this path (one click grants access, so no site may frame it).
- `?next=` on sign-in accepts only this path (`safeNextPath` in `src/lib/zapierAuthorize.ts`). Do not widen it to a general redirect. "Forgot password" does not carry it: after a reset the member clicks Sign in again in Zapier.

| HTTP    | First error's `path`                     | Meaning                         |
| ------- | ---------------------------------------- | ------------------------------- |
| 400     | `OAUTH_INVALID_CLIENT`                   | not from our Zapier app         |
| 400     | other                                    | incomplete request              |
| 402/403 | `ZAPIER_NOT_IN_PLAN`, `TRIAL_EXPIRED`, … | plan or billing; show `message` |
| 409     | `ZAPIER_CONNECTION_LIMIT`                | 10 active connections already   |
| 503     | `OAUTH_NOT_CONFIGURED`                   | server env not set              |

## 3. Settings endpoints

Base `/api/v1/zapier`, normal session, roles `admin`, `manager`, `hr`, `project_manager`, `employee`. Paths still say "keys"; the rows are connections.

- `GET /keys?include_revoked=true` → newest first, max 200. Admin: the company's; others: their own. Works without the plan, so a connection can always be ended.
- `DELETE /keys/:id` → the owner, or an admin for anyone's. Immediate. 404 if not theirs.
- `DELETE /keys` → admin; ends every connection; `data: { revoked }`.
- `GET /subscriptions?include_ended=&page=&limit=` → instant-trigger zaps; the hook URL is never sent.

```json
{
  "id": 14,
  "label": "Zapier",
  "owner": { "id": 42, "name": "Ayesha Rahman", "email": "ayesha@example.com" },
  "created_at": "2026-12-27T09:00:00.000Z",
  "last_used_at": "2026-12-27T09:41:12.000Z",
  "revoked_at": null,
  "revoke_reason": null,
  "active_zaps": 3
}
```

- `revoke_reason`: `user`, `admin`, `disconnect_all`, `expired` (90 days unused), `code_replay`; `rotated` and `auth_migrated` only on retired API keys.
- `active_zaps` counts instant triggers only. Never derive "connected" or "unused" from it.
- Labels for events, end reasons and revoke reasons: `zapierCopy.ts`.

## 4. Where it lives

- **Settings → App Integrations → Zapier** (admin): your connections, other members', connected zaps, "Disconnect Zapier" (type `DISCONNECT`).
- **Settings → Profile → Connected apps → Zapier** (every other Zapier role): own connections and zaps.
- Lists re-read when the window regains focus, so a new connection appears on return from Zapier.

## 5. Plan states

Admin, manager and HR read `feature_flags.zapier` and `blocked` from `GET /packages/billing/status`: not included → "View plans" instead of the button; blocked → "Go to Billing". Employees and project managers cannot read billing; the consent page tells them. Existing connections stay listed, with the "paused" banner, and resume by themselves.
