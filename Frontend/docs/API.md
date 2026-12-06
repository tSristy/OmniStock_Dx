# OmniStock DMS+IMS: API list

The mobile app talks to the backend **only** through `services/api.js`. Today every call returns sample data
(`services/mock.js`). Put the server address in `.env` as `EXPO_PUBLIC_API_URL` and the same calls go to the real server.

Endpoint names follow the backend team's style (`/companyList`, `/productList`, `/login`). Names marked **proposed**
are my guess in that style; change them in one place, `services/api.js`, once the backend confirms the real names.

## 1. Rules for every call

| Item | Value |
|---|---|
| Base URL | `EXPO_PUBLIC_API_URL` (HTTPS), e.g. `https://api.example.com` |
| Request headers | `Accept: application/json`. For JSON bodies also `Content-Type: application/json`. For file upload `multipart/form-data` (set automatically). |
| Auth header | `Authorization: Bearer <token>` on every call **except** `GET /companyList` and `POST /login`. The token comes from `/login`. |
| Field names | `snake_case`. Dates are `YYYY-MM-DD`. Money is a plain number (no currency symbol). |
| Statuses (orders, deposits) | `pending`, `approved`, `cancelled` |

### Response envelope (every call)
```json
{ "result": "SUCCESS", "data": ... }
```
The app unwraps this in one place (`services/http.js`). Screens only ever receive what is inside `data`.
- `result` = `SUCCESS` -> the app uses `data`.
- anything else, or an HTTP status that is not 2xx -> error. The app shows `message` to the user, so please send
  `{ "result": "FAILED", "message": "Wrong password" }`.
- HTTP `401` while logged in = token expired: the app logs the user out and opens Login.

## 2. Endpoint list

Where inputs go: **Header** / **Query** (after `?` in the URL) / **Body** (JSON) / **Form** (multipart). "none" = nothing to send.

### Auth
| # | Call | Auth | Header | Query | Body | `data` you send back |
|---|---|---|---|---|---|---|
| 1 | `GET /companyList` | no | none | none | none | `[{ id, code, name }]` |
| 2 | `POST /login` | no | none | none | `username`, `password`, `company_code` | `{ token, user: { id, name, dms_code, company } }` |
| 3 | `POST /logout` (**proposed**) | yes | token | none | none | `null` (optional; the app logs out on the phone either way) |

- `username` is the distributor's **DMS code**.
- `company_code` is the `code` of the company picked from #1 (for example `"1000"`). If the backend wants `id` instead, tell me; it is a one-line change.
- The token is kept in the phone's Keychain/Keystore until the user taps Log out.

### Home
| # | Call | Header | Query | Body | `data` you send back |
|---|---|---|---|---|---|
| 4 | `GET /dashboard` (**proposed**) | token | none | none | `{ as_of, order_value, sellout_value, balance, deposit_total, profile_complete }` |
| 5 | `GET /incentive` (**proposed**) | token | none | none | `{ period, earned, sales_achieved, sales_target, note }` |

- `order_value`: total of all orders until today, **excluding cancelled**.
- `sellout_value`: the distributor's sales to end customers until today.
- `balance`: current balance (same as the last ledger row). `deposit_total`: approved deposits.
- `profile_complete`: `false` while BIN or TIN is missing (shows the "Complete your profile" prompt).
- Incentive is calculated entirely by the backend. `sales_achieved`, `sales_target`, `note` are optional; without `sales_target` the progress bar is hidden. If the call fails the card is simply hidden.

### Inventory
| # | Call | Header | Query | Body | `data` you send back |
|---|---|---|---|---|---|
| 6 | `GET /productList` | token | `search` (optional) | none | `[{ id, product_name, sku, category, brand, unit_price, available }]` |

- `available` is what the distributor can order. The app hides products where `available <= 0`.
- Large catalogs: add `page` and `limit` to the query later. The app currently loads the full list.

### Orders
| # | Call | Header | Query | Body | `data` you send back |
|---|---|---|---|---|---|
| 7 | `GET /orderList` (**proposed**) | token | `days` (e.g. 15), `status` (`pending`/`approved`/`cancelled`); both optional | none | `[order]`, newest first |
| 8 | `POST /createOrder` (**proposed**) | token | none | `items: [{ product_id, qty, unit_price }]`, `note` | the created `order` with `status: "pending"` |

`order`:
```json
{ "id": "o1009", "order_no": "SO-1009", "date": "2026-11-24", "status": "pending", "total": 465000, "note": "",
  "items": [{ "product_id": "1", "product_name": "iPhone 15 Pro Max", "sku": "AAPL-IP15PM-256G", "qty": 2, "unit_price": 185000 }],
  "courier": null }
```
- `courier` stays `null` until logistics adds it, then `{ name, tracking_no, phone }`.
- **The server must re-check stock** (`qty <= available`) and **recompute prices**; do not trust `unit_price` from the phone. On a problem send `result` not SUCCESS with a `message` such as "iPhone 15 Pro Max has only 1 available."

### Finance
| # | Call | Header | Query | Body / Form | `data` you send back |
|---|---|---|---|---|---|
| 9 | `GET /ledgerList` (**proposed**) | token | none | none | `[ledger_row]`, **oldest first** |
| 10 | `GET /bankList` | token | none | none | `[{ id, accountNo, bankName, accountHead }]` (confirmed) |
| 11 | `GET /depositList` (**proposed**) | token | none | none | `[deposit]`, newest first |
| 12 | `POST /createDeposit` (confirmed in Postman) | token | none | **Form** (multipart): `depositDate` (`DD/MM/YYYY`), `narration`, `debitHead` (the bank's `accountHead`), `totalAmount`, `businessUnit` (may be empty), `customerCode`, optional file `image` (photo, PDF or any document, max 5 MB) | the created `deposit`, status `pending` |

`ledger_row`:
```json
{ "id": "L1", "date": "2026-11-10", "voucher": "DEP-901", "particular": "Bank Deposit: BRAC Bank",
  "narration": "Deposit approved", "debit": 0, "credit": 500000, "balance": 500000, "type": "Bank" }
```
- `type` is one of `Sales`, `Bank`, `Cash`, `Adjustment`.
- **debit = money out (orders), credit = money in (deposits)**. `balance` is the running balance computed by the server.

`deposit`:
```json
{ "id": "d3", "voucher_no": "DEP-955", "date": "2026-11-22", "bank_id": "1", "bank_name": "Dutch-Bangla Bank",
  "amount": 300000, "status": "pending", "attachment_url": null }
```
A deposit changes the balance only after it is approved.

`debitHead` is the `accountHead` of the bank the distributor picked from `/bankList` (for example `"1054"`), not the numeric `id`. `customerCode` and `businessUnit` come from the logged-in user. The attachment can be a photo taken with the camera, a photo from the gallery, or any file from the phone.

### Profile
| # | Call | Header | Query | Body | `data` you send back |
|---|---|---|---|---|---|
| 13 | `GET /profile` (**proposed**) | token | none | none | `{ name, dms_code, company, phone, email, address, bin, tin }` |
| 14 | `POST /updateProfile` (**proposed**) | token | none | `bin`, `tin`, `phone`, `email`, `address` | the updated profile (same shape as #13) |

- **BIN and TIN are mandatory.** The app checks for a 13-digit BIN and a 12-digit TIN (`services/config.js`); please validate on the server too.
- `name`, `dms_code` and `company` are read-only in the app.

## 3. Questions for the backend team
1. Final names for the calls marked **proposed**, and whether POST or PUT is used for updates.
2. Does `/login` expect `company_code` or the company `id`?
3. What does `/login` return: token only, or token plus user details? What is the token field called?
4. Auth header: is it `Authorization: Bearer <token>`, or another header name?
5. Error shape: for a wrong password, what do you send? (The app expects a `message` text next to a non-SUCCESS `result`.)
6. Does `/login` return `customerCode`, `companyCode` and `businessUnit` for the user? The app sends them in orders and deposits.
7. Which endpoint supplies the sell-out value, and is there a way for the distributor to enter sell-out in the app?

## 4. Not built yet (in the business proposal)
Notifications (send to all/individual, read status), pagination, token refresh, order/deposit push updates, and a sell-out entry screen.
