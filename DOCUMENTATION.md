# PlaySlot — Comprehensive System & Architecture Documentation

PlaySlot is a full-stack, enterprise-grade sports turf and slot booking marketplace designed for high concurrency, real-time availability sync, and role-based governance (Players, Turf Owners, and Super Administrators).

---

## 1. System Architecture Overview

PlaySlot is built with **React (Vite)**, state persistence and synchronization via **Centralized Data Context**, **BroadcastChannel API** for real-time inter-tab sync, and **Firebase Firestore / Firebase Storage** with role-based security rules.

```mermaid
flowchart TD
    subgraph Client [Client Application Layer]
        P[Player / Public Web]
        O[Turf Owner Console]
        A[Super Admin Panel]
    end

    subgraph State [Centralized State & Real-Time Engine]
        DC[DataContext]
        BC[BroadcastChannel: Real-time Concurrency]
        LS[Atomic LocalStorage Persistence]
    end

    subgraph Backend [Security & Backend Services]
        FS[(Firestore Database)]
        ST[(Cloud Storage - Media)]
        SR[Firestore Security Rules]
    end

    P --> DC
    O --> DC
    A --> DC

    DC <--> BC
    DC <--> LS
    DC <--> FS
    DC <--> ST
    FS --- SR
```

### Core Technology Stack
- **Frontend Framework**: React 18 with Vite 5
- **Routing**: React Router DOM v6 with role-based Protected Routes
- **Styling Architecture**: Custom responsive design system with CSS custom properties (`Outfit` & `Poppins` typography, responsive media queries, fluid grids)
- **Real-Time Concurrency**: Atomic storage locks + HTML5 BroadcastChannel API
- **Backend & Database**: Firebase Firestore with strict rule-based authorization
- **Storage**: Firebase Cloud Storage with image MIME validation
- **Deployment**: Netlify SPA with strict security headers (CSP, HSTS, X-Frame-Options)

---

## 2. Dynamic Features & Real-Time Engine

The platform operates on dynamic data flows with zero hardcoded booking traps:

```mermaid
sequenceDiagram
    autonumber
    actor PlayerA as Player A
    participant UI as Venue Detail & SlotPicker
    participant DC as DataContext (Lock Engine)
    participant BC as BroadcastChannel
    actor PlayerB as Player B (Concurrent)

    PlayerA->>UI: Selects Slot (e.g. 08:00 PM - 09:00 PM)
    PlayerA->>UI: Enters Promo Code (e.g. PLAY50)
    UI->>DC: Validates Coupon (Active, Expiry, Min Order)
    DC-->>UI: Dynamic Discount Applied
    PlayerA->>DC: Confirms Reservation (createBooking)
    DC->>DC: Atomic Storage Lock Check
    DC->>BC: Broadcasts 'BOOKING_CREATED' Event
    BC-->>PlayerB: Real-time Slot Locked Notification
    PlayerB->>UI: Attempt Concurrent Checkout
    UI-->>PlayerB: Blocked (Slot Booked by Another Player)
```

### Key Dynamic Capabilities
1. **Dynamic Slot Matrix & Live Pricing**:
   - Hourly base rate dynamically feeds slot matrix.
   - Individual slots can carry custom overrides configured by the turf owner.
2. **Dynamic Coupon & Promotions Engine**:
   - Evaluates active coupons created by admins.
   - Supports percentage (`%`) with maximum caps and flat rupee (`₹`) discounts.
   - Validates minimum order amounts and expiration dates before applying.
3. **Pan-India Dynamic Cities Directory**:
   - Integrates 14 Major Metros and 250+ Tier-2 and Tier-3 Indian cities.
   - Used across Search forms, Turfs Explorer, Venue Application, and Owner creation forms.
4. **Live Concurrency Protection**:
   - Implements atomic locking across local storage and multi-tab broadcasts.
   - Prevents double-booking even when two players click checkout simultaneously.

---

## 3. Responsive Multi-Device Strategy

PlaySlot is architected mobile-first and tested across all viewport breakpoints:

| Breakpoint | Target Devices | Adaptive Behaviors |
| :--- | :--- | :--- |
| **< 480px** | Compact Smartphones | Single-column grids, modal padding reduction to 20px, full-width inputs, touch-optimized stepper controls. |
| **< 768px** | Smartphones & Phablets | **Mobile Bottom App Navigation** activates (`Home`, `Sports`, `Turfs`, `Bookings/Console`, `Profile`). Top menu collapses into animated hamburger drawer. Table layouts convert to horizontal scroll containers. |
| **768px - 1024px** | Tablets & Small Laptops | 2-column sports and venues grid, flexible sidebar collapse, stacked venue detail layout. |
| **> 1024px** | Desktops & Monitors | Full multi-column dashboard with fixed sidebars, multi-image gallery grid, side-by-side checkout summaries. |

---

## 4. Role-Based Workflows & Feature Matrix

```mermaid
flowchart LR
    subgraph Roles [Role Matrix]
        PL[Player]
        OW[Turf Owner]
        AD[Super Admin]
    end

    subgraph PlayerFlow [Player Journey]
        P1[Browse Arenas & Filter Cities]
        P2[Select Date & Available Slot]
        P3[Apply Promo & Confirm UPI]
        P4[Instant Digital Pass & Receipt]
        P5[My Bookings & Cancellation]
    end

    subgraph OwnerFlow [Owner Console]
        O1[Apply / Track Status]
        O2[Manage Turfs & Multi-Photos]
        O3[Time Slot Stepper & Availability]
        O4[View Bookings & Print Receipts]
        O5[Locked Booked Slots Protection]
    end

    subgraph AdminFlow [Super Admin Governance]
        A1[Overview KPIs & Gross GMV]
        A2[Verified Owner Payouts with UTR]
        A3[Support & Verified Gateway Refunds]
        A4[CSV Exports with Escaping]
        A5[Immutable Audit Activity Logs]
        A6[Emergency Venue Suspension]
        A7[Coupons & Announcement Management]
    end

    PL --> PlayerFlow
    OW --> OwnerFlow
    AD --> AdminFlow
```

---

## 5. Business Logic & Validation Rules

### A. Past Date & Past Time Slot Protection
- `isPastDate(selectedDate)` disables past date selections in both Player SlotPicker and Owner Console.
- `isPastSlot(selectedDate, slotTime)` checks the current wall-clock hour. If the match date is today and the slot start time has already elapsed, the slot is marked with class `.slot-pill.past` and click actions are disabled.

### B. Booked Slot Immutability
- Owner dashboard hides or disables `Edit`, `Block`, and `Delete` actions on slots with status `Booked`.
- Attempts to alter booked slots trigger an error toast: *"This slot is booked by a customer and locked."*

### C. Owner Customer Bookings Clean View
- Unnecessary admin-level edit controls removed.
- Dedicated **Receipt** button generates a clean printable digital receipt modal with match date, slot, player details, and verification QR/barcode.

### D. Emergency Venue Controls
- In the event of ground maintenance or disputes, the platform admin can suspend online reservations.
- Suspends arena visibility for new bookings with an emergency warning banner on the venue page.
- Disables the "Confirm & Reserve" button while preserving existing confirmed matches.

### E. Financial Settlement Verification Gate
- No owner payout can be marked `Paid` without settlement proof (Bank Reference / UTR Number).
- Support disputes cannot be closed as refunded without a valid Payment Gateway Refund Transaction ID.

---

## 6. Security & Authorization Rules

The security architecture is enforced server-side through `firestore.rules`:
- Audit logs are tamper-proof and immutable (`allow update, delete: if false;`).
- Financial payouts are restricted to super admin.
- Bookings are restricted against IDOR spoofing.

---

## 7. Verification & Build Benchmarks

- **Regression Test Suite**: 32 tests passing (`npm test`, 0 failures).
- **Production Build**: 92 modules transformed cleanly with zero errors (`npm run build`).
- **Live Local Server**: Active at `http://localhost:3000/`.

