# StayWise: PG and Hostel Management Platform

> This document is the complete product plan: what the application is, why it exists, how every part behaves, and how it is built. No code has been written yet.

## Contents

1. [What we are making](#1-what-we-are-making)
2. [Why we are making it](#2-why-we-are-making-it)
3. [Principles](#3-principles)
4. [Words used in this document](#4-words-used-in-this-document)
5. [Roles](#5-roles)
6. [Registration and invitations](#6-registration-and-invitations)
7. [Permissions](#7-permissions)
8. [Core features](#8-core-features)
9. [Money](#9-money)
10. [Renewal, move-out and transfer](#10-renewal-move-out-and-transfer)
11. [Optional features and toggles](#11-optional-features-and-toggles)
12. [Owners with many PGs](#12-owners-with-many-pgs)
13. [Subscriptions](#13-subscriptions)
14. [Super Admin dashboard](#14-super-admin-dashboard)
15. [Account ownership and recovery](#15-account-ownership-and-recovery)
16. [Audit log](#16-audit-log)
17. [Notifications](#17-notifications)
18. [Screens](#18-screens)
19. [Website and mobile app](#19-website-and-mobile-app)
20. [Technology](#20-technology)
21. [Data model](#21-data-model)
22. [Security and privacy](#22-security-and-privacy)
23. [Legal points to confirm](#23-legal-points-to-confirm)
24. [Quality requirements](#24-quality-requirements)
25. [Running costs](#25-running-costs)
26. [Future ideas](#26-future-ideas)
27. [Decisions](#27-decisions)

---

## 1. What we are making

StayWise is an online platform for running paying guest accommodation (PGs) and hostels in India. It works as an Android app and a website, and replaces the paper register, the calculator and scattered WhatsApp messages.

- **Owners** see all their PGs, their money and their staff in one place.
- **Managers** run one or more PGs.
- **Wardens** handle daily work inside one building, without seeing money.
- **Tenants** see their rent, receipts and requests.
- **The Super Admin** (the platform owner) controls registrations, features and subscriptions.

Many unrelated owners use the same platform, and each owner's data is completely separate. The platform is **free at launch** and is built so that paid subscriptions can be switched on later without rebuilding it.

### Not included

- It is not a booking marketplace where people compare PGs.
- It never holds tenants' rent. Rent goes directly to the PG's owner.
- It is not full accounting or tax-filing software. It provides exports for an accountant.

## 2. Why we are making it

| Problem today | What the application does |
|---|---|
| Rent is tracked in a register, so nobody is sure who has paid | Creates rent every month and shows paid, part-paid and late tenants |
| A manager collects cash, and the owner cannot tell how much they still hold | Tracks every rupee from tenant to manager to owner |
| Electricity bills cause arguments | Shows readings, photo, rate and each person's share |
| An empty bed goes unnoticed and loses a month's rent | Shows every bed's status live |
| One manager cannot be present in every building | Gives on-site wardens their own limited access |
| When a manager leaves, the records leave too | Keeps records with the PG, not with the person |
| Complaints are made verbally and forgotten | Gives each complaint an owner, a status and a history |
| A shared login means no one knows who changed what | Gives each person their own account and records important actions |

## 3. Principles

These rules settle design arguments. If a new idea breaks one, the idea changes.

1. **The server decides access.** Hiding a button is not security. The server never sends data a person is not allowed to see.
2. **Money records are never edited or deleted.** A mistake is fixed with a reversal entry, so the history stays honest.
3. **Data belongs to the PG's owner, not to staff.** Staff can change without losing anything.
4. **Turning something off never deletes data.** This applies to features, staff access and expired subscriptions.
5. **Every role sees only its own work.** Screens stay simple because unrelated items do not appear.
6. **Owners can always take their data out.** Export stays available on every plan, even after expiry.
7. **Rules are settings.** Due dates, late fees, notice periods and prices are not fixed in code.

## 4. Words used in this document

| Word | Meaning |
|---|---|
| **Owner account** | The business account that holds one or more PGs |
| **PG** | One building or branch |
| **Assignment** | A link between one person, one role and one PG (or owner account) |
| **Stay** | One tenant's period in one bed, from check-in to check-out |
| **Due** | An amount a tenant must pay, such as rent or an electricity share |
| **Handover** | Cash a manager gives to the owner |
| **Core feature** | Always on for every PG |
| **Optional feature** | Turned on or off by the owner for each PG |
| **Entitlement** | The right to use a feature, given free or bought |

---

## 5. Roles

```
Super Admin                 controls the platform
    └── Owner               owns one or many PGs
          └── Manager       runs one or many PGs
                └── Warden  works on site in a PG
                      └── Tenant  lives in a bed
```

### What each role is for

**Super Admin.** Runs the platform: approves registrations, controls features and prices, and suspends accounts. The Super Admin does not see tenants' personal details by default.

**Owner.** Owns the business. Creates PGs, appoints managers, turns features on, sets permissions and sees all money, including what each manager holds.

**Manager.** Runs daily operations for the assigned PGs: admits tenants, collects rent if permitted, checks bills, and manages wardens. A manager may work for more than one owner; those owners' data never mixes.

**Warden.** The person physically present in the building. A warden:

- sees which beds are empty, occupied or on notice;
- completes check-in and check-out on site (keys, room condition, photos);
- enters meter readings, updates complaints and sees the meal count when those features are on;
- keeps the visitor register and posts notices when those features are on;
- **never** sees rent, deposits, dues, bill amounts or manager cash.

If a tenant offers cash to a warden, the warden directs them to the manager. There is no cash entry in the warden's app.

**Tenant.** Sees only their own stay: dues, receipts, documents, requests, and any optional feature that is on for their PG.

### One person, many roles

A role is not stored on the person. It is stored on an **assignment**, so any combination works with one login:

| Person | Assignments |
|---|---|
| Ravi | Owner of PG A and PG B; also Manager of PG A |
| Neha | Manager of PG A, PG B and PG C |
| Karan | Owner of PG D; also Manager of PG A for Ravi |
| Suresh | Warden of PG B |

A switcher at the top of the app changes the current PG and role. The current role decides what appears, so Karan never sees Ravi's other PGs while working as manager of PG A.

---

## 6. Registration and invitations

There is no shared registration code. Staff join through a personal invitation. Tenants join through an invitation or an approved request.

### Who can bring in whom

| Person joining | Invited by | How |
|---|---|---|
| Owner | Signs up directly, or invited by Super Admin | Email verification, then PG registration |
| Manager | Owner | Invitation |
| Warden | Owner or Manager | Invitation |
| Tenant | Owner or Manager; Warden if permitted | Invitation, or a joining request that is approved |

An owner who also manages a PG adds the manager role to themselves; no invitation is needed.

### Rules for every invitation

- **Unique.** Each link contains a long random value. The database stores only its fingerprint (hash), so a leaked database does not reveal usable links.
- **Time-limited.** Staff links expire after 3 days and tenant links after 7 days. Both are settings.
- **Single use.** A link stops working as soon as it is accepted.
- **Pre-filled.** The link already carries the role, the PG or PGs, and the permissions. The person accepting cannot change them.
- **Cancellable.** The sender can cancel it. Resending creates a new link and disables the old one.

### Making sure the right person joined

A link can be forwarded, so holding it is not enough.

- **Email invitation:** the person must use the invited email address. This is the standard method for managers, because managers may handle money.
- **Mobile invitation:** the sender shares the link through WhatsApp or SMS from their own phone, at no cost to the platform. The person enters the invited number. Until SMS OTP is turned on, the number is unverified, so the sender must confirm "Yes, this is the right person" before access begins.

### Owner registration

```
Sign up → verify email → enter PG details → approval → plan → PG active
```

1. The owner signs up and verifies their email.
2. They enter the PG's name, address and number of beds.
3. The Super Admin approves or rejects it with a reason. Automatic approval is a platform setting.
4. The owner selects a plan. At launch this is the Free plan.
5. If the plan has a price, payment is taken.
6. The PG becomes active automatically.

Approval comes **before** payment, so a rejected registration never needs a refund.

### Tenant joining request

Each PG has its own joining page, available as a link or a QR code at reception. The page only submits a request and gives no access. The manager then approves it and assigns a bed, or rejects it. Repeated requests are rate-limited to stop spam.

---

## 7. Permissions

Managers and wardens do not all have the same permissions. Each role starts with sensible defaults, and the owner adjusts them **for each person and each PG**.

| Value | Meaning |
|---|---|
| **Yes** | Always allowed |
| **On** | Allowed by default; can be turned off |
| **Off** | Not allowed by default; can be turned on |
| **No** | Never allowed and cannot be turned on |

| Permission | Owner | Manager | Warden |
|---|---|---|---|
| View rooms and beds | Yes | Yes | Yes |
| Manage PG details, rooms and beds | Yes | On | No |
| Change rates, rules and UPI ID | Yes | Off | No |
| Turn features on or off | Yes | No | No |
| Manage managers | Yes | No | No |
| Manage wardens | Yes | On | No |
| Invite tenants | Yes | On | Off |
| Approve tenants | Yes | On | Off |
| Complete check-in and check-out on site | Yes | On | On |
| View tenant ID documents | Yes | On | No |
| Upload tenant documents | Yes | On | On |
| View and manage payments | Yes | On | No |
| Confirm UPI payments | Yes | On | No |
| Add late fee waivers or discounts | Yes | Off | No |
| Approve move-out settlement | Yes | On | No |
| Approve stay renewals | Yes | On | Off |
| Approve transfers | Yes | On | Off |
| View reports with money | Yes | On | No |
| Export data | Yes | Off | No |
| View audit log | Yes | Off | No |
| Manage subscription | Yes | No | No |

Extra rules:

- Nobody can give a permission they do not have.
- A manager can adjust only the wardens in their own PGs.
- When a warden may approve tenants or renewals, they see the person, bed and dates, but **not** the rent. The manager or owner sets the amounts first.
- A permission change takes effect on the person's next action, without logging in again.

### How access is decided

Every request passes these checks on the server, in this order:

1. Is the person logged in with a valid session?
2. Do they have an active assignment for this PG or owner account?
3. Is the owner account allowed to do this in its current subscription state?
4. For optional features: is the feature released, is the owner entitled to it, and is it on for this PG?
5. Does their role and permission allow this action?

If any answer is no, the request is refused and no data is sent.

---

## 8. Core features

Core features are always on and stay in every plan.

### 8.1 PG setup

The owner creates a PG, then adds floors, rooms and beds. Rooms can be created in bulk: for example, "Floor 1, rooms 101 to 110, 2 beds each". Each PG has its own:

- name, address, contact number and photos;
- default rent and deposit for each room type;
- rent due day, late-fee rule and notice period;
- UPI ID for collecting rent;
- house rules shown to tenants.

### 8.2 Live bed map

| Status | Meaning |
|---|---|
| **Vacant** | Ready for a tenant |
| **Reserved** | Held for an approved tenant who has not arrived |
| **Occupied** | A tenant lives here |
| **On notice** | A tenant still lives here and has a leaving date |
| **Blocked** | Under repair or not for rent |

A bed on notice still counts as occupied. The map also shows how many days a bed has been vacant. A status changes because of an event such as check-in, not because someone edits it, so the map cannot disagree with the tenant list. Only Blocked is set by hand.

The database itself prevents two active stays in one bed, even if two managers press Save together.

### 8.3 Tenants

A tenant record contains name, phone, email, emergency contact, documents, stay dates, rent, deposit and history.

Documents are ID proof, photo, signed agreement and police verification. Each shows Missing, Uploaded, Verified or Rejected.

```
Requested or invited → Approved (bed reserved) → Active → On notice → Checked out
```

**Check-in:** the manager approves the tenant and sets rent and deposit. On arrival, the warden or manager completes the checklist: keys given, room photos taken and existing damage noted. The stay then becomes Active and the bed becomes Occupied. This record protects both sides at move-out.

**Import:** an owner can upload existing tenants from Excel. The app shows errors row by row and saves nothing until the owner confirms.

### 8.4 Today screen

Each role opens to the work waiting for them, not a wall of charts.

| Role | Shows |
|---|---|
| Owner | Money collected and pending, vacant beds, handovers and approvals waiting |
| Manager | Late rent, requests, payments to confirm, arrivals and departures |
| Warden | Arrivals, departures, readings due, open complaints |
| Tenant | Amount due, request status, latest notice |

### 8.5 Reports

- Rent collected, pending and late
- Deposits held and refunded
- Cash held by each manager
- Occupancy and vacant days
- Move-ins and move-outs

Reports can cover one PG or all PGs, for any date range, with Excel and PDF download. If Expenses is on, income minus expenses is also available.

---

## 9. Money

### 9.1 Basic rules

- Amounts are stored as whole paise, never as decimals, to avoid rounding errors.
- A confirmed payment cannot be changed. A mistake is corrected with a **reversal** and a new entry, both visible.
- Every entry records who made it, when, and for which PG.
- Receipt numbers run in order for each PG and are never reused.

### 9.2 Monthly rent

Rent dues are created automatically for every active stay. Running the job twice cannot charge a tenant twice.

**Part months** are charged by days:

```
part rent = monthly rent × days stayed ÷ days in that month
```

Example: rent is ₹7,500 and a tenant joins on 11 June. They stay 20 of 30 days, so June's rent is ₹5,000.

An owner can choose full-month charging instead.

| Due status | Meaning |
|---|---|
| **Pending** | Created and not yet late |
| **Part-paid** | Some amount is still due |
| **Paid** | Fully paid |
| **Late** | The due day has passed with an amount unpaid |
| **Waived** | Cancelled by a permitted person, with a reason |

Late fees are off by default. An owner can set a fixed or per-day fee, with a maximum.

### 9.3 Receiving payments

**UPI**

1. The app shows the PG's UPI QR code, or opens a UPI app, with the amount filled in.
2. The tenant pays the owner directly and enters the UPI reference number.
3. The payment shows as **Submitted**. It is not yet counted as received.
4. Someone who can see the receiving bank account checks it and confirms or rejects it.
5. On confirmation, the receipt is created and the due is reduced.

The same reference number cannot be used twice in one owner account. If a manager cannot see the receiving account, the owner should turn off that manager's "Confirm UPI payments" permission and confirm payments themselves.

**Cash**

A permitted manager records the amount. The tenant immediately gets a notification and a receipt. This makes it hard to collect cash without recording it.

**Part and advance payments** are allowed. Payments clear the oldest due first unless the manager chooses another due. Extra money becomes tenant credit.

### 9.4 Money held by each manager

Because every cash payment records who collected it, the owner sees:

```
cash with manager = cash collected
                  − cash refunds paid
                  − approved expenses paid from cash
                  − handovers confirmed by the owner
```

Example: ₹80,000 collected − ₹0 refunds − ₹5,000 expenses − ₹60,000 handed over = **₹15,000 still with the manager**.

- The manager records a handover, and it counts only after the owner confirms it.
- If the amount is wrong, the owner marks it disputed with a note.
- UPI is listed separately because it goes directly to the owner.
- The balance is kept separately for each PG.
- Expenses are deducted only when the Expenses feature is on.

### 9.5 Deposits

Deposits are kept apart from rent and are never counted as income. The owner sees the total currently held, because that money must be returned.

---

## 10. Renewal, move-out and transfer

### 10.1 Stay renewal

Some stays have an end date. Before it, the tenant and manager are reminded.

1. The tenant requests renewal, or the manager offers it.
2. The manager or owner sets the new dates and rent.
3. The tenant accepts.
4. A permitted person approves it.

The old terms remain in history. This is different from **subscription renewal**, which is between the owner and the platform.

### 10.2 Move-out

1. The tenant gives notice with a leaving date. The app shows whether it meets the notice period.
2. The bed becomes On notice, so a new tenant can be found early.
3. On the last day, the warden completes the check-out checklist with photos.
4. The app prepares the settlement and the manager reviews it.
5. The tenant sees every deduction and can accept or dispute it.
6. The refund is recorded, the stay closes and the bed becomes Vacant.

Example:

| Item | Amount |
|---|---|
| Deposit held | ₹15,000 |
| Unpaid rent | − ₹2,000 |
| Electricity share | − ₹600 |
| Broken lock | − ₹500 |
| **Refund** | **₹11,900** |

If deductions are more than the deposit, the remaining amount stays as a due. A dispute does not block the bed from being vacated; only the settlement stays open.

### 10.3 Transfer from PG A to PG B

1. The tenant requests a transfer and a date.
2. PG A's manager approves the checkout.
3. PG B's manager approves admission and reserves a bed.
4. On the transfer date, check-out and check-in happen as one action.
5. The old stay is closed and preserved, and a new stay begins.

Rules:

- If PG B rejects or does not respond, nothing changes. The tenant keeps their current bed.
- PG A charges up to the day before the transfer, and PG B charges from the transfer date. No day is charged twice.
- If the same manager runs both PGs, they can approve both steps, and both are recorded.
- A move to another bed in the same PG uses a shorter version with one approval.

| | Same owner | Different owners |
|---|---|---|
| Deposit | Carried over; any difference is collected or refunded | Settled by PG A; PG B takes its own |
| Unpaid dues | Can be carried over if the owner allows it | Settled at PG A |
| History visible to PG B | Full stay history in that owner account | Only what the tenant agrees to share |

In both cases the tenant keeps access to their own receipts and past stays.

---

## 11. Optional features and toggles

### 11.1 The idea

Every PG begins with the simple core. The owner then opens the **Features** page, which works like an app store inside the application, and turns on only what that PG needs.

| Status | Who sees it | What the owner can do |
|---|---|---|
| **On** | Everyone whose role uses it | Use it or turn it off |
| **Available** | Owner only | Turn it on |
| **Locked** | Owner only | See preview and price, then buy it separately |
| **Being built** | Owner only; disabled | Read about it, press "I want this" |
| **Coming soon** | Owner only; disabled | Read about it, press "I want this" |

"I want this" counts interest by owner, so the Super Admin can decide what to build next.

### 11.2 What happens when a feature is turned on

Example: the owner turns on Electricity for PG A.

1. A short setup asks for the rate and the splitting method.
2. The manager is notified and sees **Electricity** in the menu.
3. The warden sees **Meter reading**, without amounts.
4. Tenants of PG A see **My bill**.
5. PG B is unchanged, because features are set for each PG.

The owner can copy feature settings from one PG to another.

### 11.3 Rules

- A feature appears only to roles that use it. An expense feature never appears to a warden.
- Turning a feature off hides it but keeps its data. Turning it on again restores everything.
- If work is unfinished, such as unpaid electricity bills, the app lists it before the feature is turned off. Dues already created remain payable.
- If a feature needs another one, the app says so and offers both.
- New features can be released to selected owners for testing before everyone.

### 11.4 Features planned for launch

#### Electricity

The warden enters each room's reading with an optional meter photo. The manager checks and sends the bills.

```
units = current reading − previous reading
room bill = units × rate
tenant share = room bill × tenant's days ÷ total days of all tenants in the room
```

Example for October: 4,400 − 4,186 = 214 units. At ₹9, the room bill is ₹1,926. Tenant A stayed 31 days and Tenant B stayed 10, making 41 days in total.

| Tenant | Days | Share |
|---|---|---|
| A | 31 | ₹1,456 |
| B | 10 | ₹470 |
| **Total** | **41** | **₹1,926** |

- Shares are rounded to whole rupees, and the total always equals the room bill.
- A reading lower than the previous one is refused unless it is marked as a meter replacement.
- Unusually high usage gives a warning before bills are sent.
- The manager can mark units as a PG cost, for example when the room was empty.
- Equal splitting and a fixed monthly charge are also available.

#### Complaints

A tenant selects a category, adds a description and photos, and submits.

```
New → Seen → In progress → Fixed → Closed
```

The manager assigns it to a warden. The tenant is told about each change, can reopen it after it is marked Fixed, and can rate the result. Complaints waiting too long are highlighted to the manager, then the owner.

#### Food menu and meal count

The manager sets the weekly menu and meal times. A tenant can skip a meal before a cut-off time. The warden sees the number of meals to prepare, and tenants can rate meals. Skipping a meal does not reduce the food charge unless the owner sets a rebate.

#### Notice board

Managers and wardens post notices to the whole PG or one floor. Important notices can be pinned, and the sender can see how many people have read them.

#### Visitor register

The warden records name, phone, purpose, tenant visited, entry and exit time. A tenant can pre-approve a guest. Visitor records are deleted automatically after a set period.

#### Expenses

The manager records an expense with category, amount and bill photo. Expenses above the owner's limit need approval. Only approved cash expenses reduce the manager's cash balance.

#### Vacancy page and enquiries

A public page shows vacant beds, photos, facilities and rent, and can be shared as a link. Enquiries go to the manager and are tracked as New, Contacted, Visited, Joined or Lost. The page never shows tenant names or which person is in which bed.

### 11.5 Who sees what

| Feature | Manager | Warden | Tenant |
|---|---|---|---|
| Electricity | Checks and sends bills | Enters readings; no amounts | Own share, reading and photo |
| Complaints | Assigns and closes | Updates and fixes | Raises and tracks own |
| Food menu and meal count | Sets menu | Sees count | Skips and rates meals |
| Notice board | Posts | Posts | Reads |
| Visitor register | Views | Records | Pre-approves guests |
| Expenses | Adds | Nothing | Nothing |
| Vacancy page | Follows up enquiries | Nothing | Nothing |

The owner can view all of these for their own PGs.

---

## 12. Owners with many PGs

An owner with five PGs uses one account and one login.

- **Combined view:** total rent, dues, occupancy, deposits and manager cash across all PGs.
- **Individual view:** the same information for one PG.
- **Comparison:** PGs side by side by occupancy, late rent and open complaints.
- **Different managers:** one manager for all PGs, one for each, or any mix.
- **Copy settings:** rates, rules and features from an existing PG to a new one.

### Moving a manager between PGs

1. The owner selects the manager, the new PG and the date.
2. The app shows unfinished work and cash still held for the old PG.
3. On the date, old access ends and new access begins.
4. The old PG's records stay with that PG. Unsettled cash remains listed against the manager until it is settled.

The owner can overlap both assignments for a few days for a smooth handover.

---

## 13. Subscriptions

At launch, every owner is on the **Free plan**. The full subscription system is designed now, and prices are switched on later.

### 13.1 How plans work

- The subscription belongs to the **owner account**, not to each manager or tenant.
- The suggested price basis is the number of active beds, which is fair to small and large owners.
- Optional features can be included in a plan or bought separately for one PG.
- The Super Admin sets prices, included features, limits and trial length without a code change.
- A price change applies from the next renewal, never in the middle of a paid period.

### 13.2 Automatic activation

```
Choose plan → pay → payment verified → activated → invoice sent
```

Activation happens only after the payment company confirms payment directly to our server. The success page in the browser is never trusted. Repeated confirmations cannot extend a subscription twice.

If payment fails, the current plan is unchanged and the owner can retry.

### 13.3 Expiry

| State | When | What works |
|---|---|---|
| **Free** | Free plan | Everything in that plan |
| **Trial** | Trying a paid plan | Everything in the trial |
| **Active** | Paid | Everything in the plan |
| **Grace** | First 7 days after expiry | Everything, with a warning to the owner |
| **Restricted** | After grace | View, export, record move-outs and deposit refunds. Other new entries stop |
| **Suspended** | Super Admin action | Owner can log in, pay, export and contact support. Staff access stops |
| **Closed** | Owner leaves | Data is exported, then removed after the retention period |

Renewal reminders go to the owner 7, 3 and 1 days before expiry, and on the day. All periods are settings.

**Tenants are never punished for an owner's unpaid subscription.** In every state except Closed, they can still see receipts, deposits and stay history. Before closing, they are invited to download them.

If an owner does not renew a single paid feature, only that feature stops accepting entries. The rest of the PG keeps working.

### 13.4 Two separate kinds of payment

| | Tenant to owner | Owner to platform |
|---|---|---|
| For | Rent, deposit, electricity | Subscription and features |
| Goes to | Owner's own UPI or bank account | Platform's account |
| Method | UPI or cash, confirmed by a person | Payment gateway, confirmed automatically |

The two are never mixed in records, reports or code.

---

## 14. Super Admin dashboard

This is a separate website, not part of the public app.

| Area | What the Super Admin can do |
|---|---|
| **Overview** | See owners, PGs, beds, total tenants, active and expiring subscriptions |
| **Registrations** | Approve, reject with reason, or ask for more information |
| **Owners and PGs** | Search, view, activate, deactivate, suspend and restore |
| **Plans** | Create plans, set prices, limits and trials |
| **Subscriptions** | See payments and invoices, set or extend expiry dates, record a refund |
| **Features** | Set status, price and test group; see "I want this" counts |
| **Support** | Handle requests and, with permission, view an owner's account |
| **Audit log** | Review all administrator actions |

Limits on the Super Admin:

- The dashboard shows tenant **counts**, not names, phones, documents or payments.
- To help with a problem, support access must be approved by the owner. It is read-only, ends automatically after a short time and is recorded.
- Suspension needs a written reason. For non-payment, it comes only after the reminder and grace periods.
- Two-step login is compulsory.

---

## 15. Account ownership and recovery

### Staff changes

- The owner can change a manager at any time.
- **Revoking access works immediately**, on the person's next action, even if their app is open.
- Revoking access never waits for pending cash to be settled. The amount stays listed as outstanding.
- Another manager can take over the PG at once, with all its tenants, dues, complaints and history.
- A PG can run without a manager; the owner receives the manager's approvals until one is assigned.
- Removing one assignment does not affect the person's other roles or PGs.

### Account recovery

1. The person enters their email or mobile number.
2. A short-lived, single-use link or code goes to the **verified** contact.
3. They set a new password, and all other devices are logged out.
4. A notice goes to every verified contact.

The screen gives the same reply whether or not the account exists, so outsiders cannot find out who is registered.

Tenants and wardens without a verified contact can get a reset link through their manager. It opens only their password reset; the manager never sees or sets the password.

If an **owner** has lost both email and mobile, the Super Admin checks their identity and PG documents. A 24-hour wait and notices to the old contacts help to stop a takeover.

### Changing contact details

A new email or mobile must be verified before it replaces the old one. The old contact is informed.

### Transferring a PG to another owner

When a PG is sold, the current owner starts the transfer, the new owner accepts and the Super Admin approves it. Rooms, tenants, deposits and dues move together. Staff assignments end unless the new owner keeps them. Past income records stay available to the old owner for their accounts.

---

## 16. Audit log

The audit log answers: **who did what, when, where, and what changed?**

Recorded actions include:

- logins, failed logins, password and contact changes;
- invitations sent, accepted and cancelled;
- role, permission and manager changes;
- payments, reversals, waivers, handovers and refunds;
- tenant approval, transfer, renewal and move-out;
- viewing or downloading an ID document;
- feature toggles, rate and rule changes;
- subscription changes, suspensions and support access;
- data exports.

Each entry stores the person, role, PG, action, old value, new value, time and device. Passwords, full document numbers and document images are never stored in it.

Entries cannot be edited or deleted through the application by anyone, including the Super Admin. Owners see the log for their own account and can filter it by person, PG, action and date.

---

## 17. Notifications

| Method | Use | Cost |
|---|---|---|
| In-app | Everything | Free |
| Phone push | Rent, requests, complaints, approvals | Free |
| Email | Invitations, recovery, receipts, subscription | Free up to a provider's limit |
| WhatsApp share button | Staff send a ready-made message from their own phone | Free |
| Automatic WhatsApp and SMS | Reminders and OTP | Paid per use; future add-on |

| Event | Who is told |
|---|---|
| Rent created, due soon or late | Tenant; manager gets a daily summary of late rent |
| Payment confirmed or rejected | Tenant |
| UPI payment submitted | People who can confirm it |
| Handover recorded | Owner |
| Joining, renewal or transfer request | People who can approve it |
| Feature turned on | Roles that use it |
| Staff access changed | That person and the owner |
| Subscription near expiry | Owner only |

People can mute ordinary notifications, but not security alerts. Reminders are not sent at night. Payment reminders are never posted publicly or shown to wardens or other tenants.

---

## 18. Screens

| Group | Count | Screens |
|---|---|---|
| **Common** | 8 | Sign up; login; accept invitation; account recovery; PG and role switcher; notifications; profile and security; help and language |
| **Owner** | 14 | Today; my PGs; PG setup; rooms and beds setup; rates and rules; staff and permissions; bed overview; rent and deposits; manager cash; reports; features; subscription and invoices; approvals; audit log |
| **Manager** | 12 | Today; bed map; room detail; tenant list; tenant profile; invite or add tenant; approvals; rent list; record payment; cash and handover; move-out settlement; wardens |
| **Warden** | 3 | Today; check-in checklist; check-out checklist |
| **Tenant** | 8 | Home; pay rent; payments and receipts; my stay and documents; renew stay; transfer request; give notice; joining status |
| **Optional features** | 15 | Meter entry; review bills; my bill; new complaint; complaint list; complaint detail; weekly menu; edit menu; meal count; notices; post notice; visitor register; pre-approve guest; expenses; enquiries |
| **Super Admin** | 9 | Overview; registrations; owners; PGs; plans and prices; subscriptions and payments; feature control; support access; audit log |
| **Public website** | 5 | Home; pricing; PG vacancy page; PG joining page; privacy and terms |
| **Total** | **74** | |

Many are shared. For example, the warden uses the manager's bed map with money removed, so it is not built twice. An owner working as manager uses the manager screens.

### Design rules

- Large text and buttons, with one main action on each screen.
- Colour is never the only signal; every status also has a word.
- English and Hindi from the start, with room for more languages.
- Every list has a search, an empty message and a clear error message.
- Actions that cannot be undone ask for confirmation and say exactly what will happen.

---

## 19. Website and mobile app

They are different doors into the same house.

```
Android app  ─┐
iPhone app   ─┼──►  One backend  ──►  One database
Web app      ─┤
Admin site   ─┤
Public pages ─┘
```

When a manager confirms rent on a phone, the owner sees it on the website, because both use the same backend and database.

| Part | Mainly for |
|---|---|
| Mobile app | Tenants, wardens and managers: quick work, camera and notifications |
| Web app | Owners and managers: large tables and reports; also iPhone users at launch |
| Admin site | Super Admin only |
| Public pages | Visitors, vacancy links and joining requests |

**They are built together, not separately.** One shared codebase produces the Android, iPhone and web apps. On a phone the menu sits at the bottom; on a wide screen it moves to the side and lists become tables. Separate apps would mean writing every screen and fixing every bug twice.

The admin site and public pages are a second, smaller project. This keeps admin tools out of the public app and lets search engines read the vacancy pages.

The iPhone app can be released from the same code when there is demand, since Apple charges a yearly developer fee.

### Weak internet

The warden can enter meter readings and checklists offline, and they sync later. If two people changed the same item, the app shows both instead of silently overwriting one. Payments always need an internet connection.

---

## 20. Technology

The whole project uses **TypeScript**, so one team can work on every part and share rules between them.

| Part | Choice | Why |
|---|---|---|
| Mobile and web app | React Native with Expo | One codebase for Android, iPhone and web |
| Admin and public site | Next.js | Fast public pages that search engines can read |
| Backend | NestJS | Clear structure and one place for access checks |
| Database | PostgreSQL, hosted on Supabase (Mumbai region) | Reliable for money and connected records; Supabase handles backups and upgrades |
| Database access | Drizzle | Typed queries with control over SQL |
| Scheduled work | pg-boss | Runs on PostgreSQL, so no extra server is needed. Connects through Supabase's direct or session connection |
| Files | Supabase Storage, private buckets | Documents are never public |
| Push notifications | Firebase Cloud Messaging | Free and works with Expo |
| Subscription payment | Razorpay or Cashfree | Needed only when paid plans begin |
| Hosting | Backend in Docker on a server in India; database and files on Supabase | Low cost and easy to move |
| Error tracking | Sentry or similar | Finds problems before users report them |

The backend is **one application with clear modules**, not many small services. That is simpler and cheaper to run, and a module can be separated later if needed.

### Project structure

```
apps/
  mobile/      Android, iPhone and web app
  site/        Admin site and public pages
  api/         Backend
packages/
  shared/      Types, validation, permission names, money calculations
  ui/          Colours, buttons and shared components
```

### Backend modules

`auth` · `invitations` · `access` · `owners` · `pgs` · `beds` · `tenants` · `stays` · `money` · `handovers` · `transfers` · `features` · `subscriptions` · `notifications` · `files` · `reports` · `audit` · `admin`, plus one module for each optional feature.

### Scheduled jobs

- Create monthly rent
- Mark dues late and apply late fees
- Send rent, stay-renewal and subscription reminders
- Expire invitations and move subscriptions between states
- Delete files and visitor records past their retention period
- Back up the database

Each job is safe to run twice. All dates use India time for billing.

---

## 21. Data model

Every business record carries its owner account ID, and its PG ID where one applies.

| Group | Tables | Purpose |
|---|---|---|
| People | `users`, `contacts`, `sessions` | Login, verified email or mobile, active devices |
| Access | `assignments`, `assignment_permissions`, `invitations` | Role in each PG, changed permissions, unique links |
| Property | `owner_accounts`, `pgs`, `rooms`, `beds`, `property_settings` | Businesses, buildings and rules |
| Tenants | `tenant_profiles`, `join_requests`, `stays`, `documents`, `checklists` | Who lives where, and when |
| Changes | `renewals`, `notices_to_leave`, `transfers`, `settlements` | Requests and approvals during a stay |
| Money | `dues`, `payments`, `payment_allocations`, `ledger_entries`, `handovers` | What is owed, paid and held |
| Features | `features`, `entitlements`, `pg_features`, `feature_interest` | Status, rights, toggles and votes |
| Billing | `plans`, `subscriptions`, `subscription_payments`, `invoices` | Owner's payments to the platform |
| System | `notifications`, `audit_log`, `support_access` | Messages, history and controlled support |
| Optional | `meter_readings`, `electricity_bills`, `complaints`, `menus`, `meal_skips`, `announcements`, `visitors`, `expenses`, `enquiries` | One group for each optional feature |

### Main connections

```
owner_account ── pgs ── rooms ── beds ── stays ── tenant
      │           │                        │
 subscription  pg_features         dues ── payments

user ── assignments ── role + PG + permissions
```

### Rules enforced by the database

- One bed cannot have two active stays at the same time.
- One UPI reference cannot be used twice in an owner account.
- One stay cannot have two rent dues for the same month.
- One invitation can be accepted only once.
- Confirmed payments and audit entries cannot be updated or deleted by the application.
- Row-level security blocks one owner account's records from another, as a second lock behind the backend checks.

Shared history uses the same person record with separate stays. This is why a tenant can move PGs and keep their history, while each owner sees only the stays in their own account.

---

## 22. Security and privacy

### Login

- Passwords are stored with Argon2id and cannot be read by anyone.
- Repeated failed logins are slowed down.
- People can see and log out their devices.
- Two-step login is compulsory for the Super Admin and available to everyone else.

### Data

- All traffic is encrypted. Files and backups are encrypted when stored.
- ID documents open through links that expire within minutes, and every view is logged.
- Only masked Aadhaar is accepted: the app asks for the masked copy and stores at most the last four digits.
- Uploaded files are checked for type and size.
- Secrets such as database passwords are never kept in the code.

### Privacy

- Tenants are told what is collected and why before they give it.
- Tenants can see, correct and request deletion of their data. Money records needed by law are kept, with the reason explained.
- ID documents are deleted 90 days after move-out by default, unless a dispute is open.
- Real tenant data is never used for testing.
- Data is never sold or used for advertising.

---

## 23. Legal points to confirm

These affect the design and must be checked with a lawyer or chartered accountant before public launch. This section is not legal advice.

| Topic | What it means for us |
|---|---|
| **Data protection (DPDP Act and Rules)** | Main duties are due to begin around mid-May 2027. Consent, deletion and breach handling are designed in from the start |
| **Tenants under 18** | Handling a child's data needs a parent's verifiable consent. Student hostels need a guardian step |
| **Holding rent** | Collecting rent on behalf of owners may fall under RBI payment aggregator rules. Rent therefore goes directly to the owner |
| **GST on rent** | Stays up to ₹20,000 per person per month and of at least 90 continuous days are generally exempt. Tax is a setting, not fixed in code |
| **GST on subscriptions** | The platform's own invoices may need GST when paid plans begin |
| **Police verification** | Rules differ by state and city. The app tracks status; the PG remains responsible |
| **Play Store** | A privacy policy and a way to delete an account are required |

---

## 24. Quality requirements

No software can honestly promise zero bugs. The application is ready for public use only when all of these are true:

| Area | Must be true |
|---|---|
| **Separation** | Automated tests try to open another owner's or PG's data on every API route, and all fail |
| **Warden and money** | Tests confirm that no response to a warden contains a money amount |
| **Money** | For a full month, dues, payments, deposits and manager cash match a real PG's register exactly |
| **Revoked access** | A removed manager is refused on the very next request |
| **Double actions** | Pressing Pay, Confirm or Accept twice creates one result |
| **Bed conflicts** | Two people assigning the same bed at once gives one success and one clear error |
| **Toggles** | Turning every feature off and on again loses no data |
| **Expiry** | Every subscription state allows exactly what section 13 says |
| **Backup** | A daily backup outside the main server has actually been restored in a test |
| **Speed** | Common screens open within 2 seconds on a normal 4G phone |
| **Real use** | One real PG completes a full billing month in the application |

Every change runs automated tests before release. Changes go to a test copy first and can be rolled back.

---

## 25. Running costs

These are planning estimates and should be checked before launch.

| Item | Approximate cost |
|---|---|
| Server for the backend, at small scale | ₹1,000–2,000 per month |
| Supabase (database and files) | Free while building; Pro plan about US$25 per month at launch |
| Domain | About ₹1,000 per year |
| Google Play account | US$25, once |
| Apple developer account | US$99 per year, only when the iPhone app is released |
| Email, push and file storage | Free or very low at small scale |
| SMS, automatic WhatsApp and gateway fees | Charged per use; off at launch |

The platform stays cheap because rent is paid directly by UPI, messages use push and share buttons, and everything runs on one server at first. Anything that costs money per use should be a paid add-on.

### How it can earn later

- A plan based on active beds, with a free level for small PGs
- Separately priced optional features
- Message packs for automatic WhatsApp and SMS
- A branded version for large PG chains

Rent records, deposits and data export should remain free permanently. Owners should be told well before any free feature becomes paid.

---

## 26. Future ideas

These can appear to owners as Coming soon.

| Feature | What it adds |
|---|---|
| Automatic WhatsApp messages | Receipts and reminders without pressing Send |
| Online payment gateway | Automatic confirmation and card payments, settled directly to the owner |
| UPI AutoPay | Monthly rent with the tenant's permission |
| Digital agreement | Online signing and automatic renewal papers |
| Attendance and late entry | Hostel attendance and night-out requests |
| Staff salary | Attendance, advance and salary for cooks and cleaners |
| Inventory | Beds, mattresses, fans and repairs |
| Laundry | Slots and item count |
| Smart meter | Automatic readings where the meter supports it |
| Parent view | Limited access for a student's parent, with consent |
| Accounting export | Ready files for Tally |
| Smart alerts | Likely late payments and beds likely to become vacant |
| More roles | Accountant, cook and technician, built from the same permission system |

---

## 27. Decisions

### Made

| Decision | Reason |
|---|---|
| Free at launch, subscription-ready | Gains users first without rebuilding later |
| Personal invitations instead of shared codes | A code can leak; an invitation is for one person |
| Roles on assignments, not people | One person can be owner, manager and tenant |
| Features toggled for each PG | Different buildings have different needs |
| Wardens can never be given payment access | Clear separation between on-site work and money |
| Rent goes directly to the owner | Lower cost and fewer legal risks |
| Approval before subscription payment | Avoids refunds for rejected registrations |
| Expired accounts become restricted, not deleted | Protects owners and tenants |
| One codebase for mobile and web | Less work and consistent behaviour |
| Supabase for the database and files only; login, permissions and money rules stay in the NestJS backend | No database server to run, while the server still decides access and money rules stay testable |

### Still open

1. Logo and colours, and domain and trademark checks for the name StayWise.
2. Should new PG registrations be approved by hand, or automatically? The plan assumes by hand at first.
3. Will the source code be public, or is only the use of the app free? The plan assumes only use is free.
4. Is SMS OTP needed at launch, despite its cost? The plan assumes no.
5. How many beds will remain free when paid plans begin?
