# SwiftCab: Epics and User Stories

| | |
|---|---|
| **Product** | SwiftCab Taxi Booking Management System |
| **Document** | Product backlog: epics, user stories and acceptance criteria |
| **Version** | 1.0 |
| **Date** | 8 December 2026 |
| **Source** | Project synopsis ([`Taxi_revised.docx`](Taxi_revised.docx)) plus the features delivered since: Own Fleet, trip types, driver trip links, returning-empty alerts, and location-based maps |
| **Audience** | Product owner, developers, QA, and anyone planning or testing a release |

---

## Contents

1. [How to read this document](#1-how-to-read-this-document)
2. [Personas](#2-personas)
3. [Epic overview](#3-epic-overview)
4. [Epics and user stories](#4-epics-and-user-stories)
   - [E01 Account and access](#e01-account-and-access)
   - [E02 Profile management](#e02-profile-management)
   - [E03 Driver onboarding and verification](#e03-driver-onboarding-and-verification)
   - [E04 Vehicle management](#e04-vehicle-management)
   - [E05 Driver availability](#e05-driver-availability)
   - [E06 Ride booking (customer)](#e06-ride-booking-customer)
   - [E07 Ride dispatch and trip lifecycle (driver)](#e07-ride-dispatch-and-trip-lifecycle-driver)
   - [E08 Fare management](#e08-fare-management)
   - [E09 Payments](#e09-payments)
   - [E10 Ratings and feedback](#e10-ratings-and-feedback)
   - [E11 Admin dashboard and operations](#e11-admin-dashboard-and-operations)
   - [E12 Own fleet: cars and drivers](#e12-own-fleet-cars-and-drivers)
   - [E13 Own fleet: rental bookings](#e13-own-fleet-rental-bookings)
   - [E14 Trip types and driver trip link](#e14-trip-types-and-driver-trip-link)
   - [E15 Returning-empty alerts and return-leg sales](#e15-returning-empty-alerts-and-return-leg-sales)
   - [E16 Maps and location](#e16-maps-and-location)
   - [E17 Platform quality (non-functional)](#e17-platform-quality-non-functional)
   - [E18 Future enhancements](#e18-future-enhancements)
5. [Traceability to the synopsis](#5-traceability-to-the-synopsis)
6. [Glossary](#6-glossary)

---

## 1. How to read this document

Each **epic** is a large capability. Each one has a goal, the personas it serves, and its user stories.

Every **user story** has:

| Field | Meaning |
|---|---|
| **ID** | `US-<epic>.<number>`, for example `US-06.03`. IDs are stable; reference them in tickets, commits and test cases. |
| **Story** | *As a* persona, *I want* a capability, *so that* a benefit. |
| **Acceptance criteria** | Testable conditions that must all be true for the story to be done. |
| **Priority** | **Must**, **Should** or **Could** (MoSCoW). |
| **Status** | **Delivered** (built and tested in the current release) or **Backlog** (planned, not yet built). |

Business rules quoted in acceptance criteria, such as limits, time windows and error behaviour, match the current implementation. If the code changes, update this document in the same pull request.

---

## 2. Personas

| Persona | Who they are | What they need most |
|---|---|---|
| **Customer (rider)** | A member of the public who books a taxi through the web app. | A fast, transparent booking with a fare known up front, live ride status, and a say in driver quality. |
| **Driver (partner)** | An independent driver with an app account and their own vehicle, who takes ride requests from the platform. | A steady flow of nearby requests, a simple trip flow, and clear earnings. |
| **Administrator (operations)** | Staff who run the platform: verify drivers, set fares, monitor rides and handle issues. | One place to see and control everything, with numbers they can trust. |
| **Fleet manager (admin)** | The administrator acting as owner of the company's own cars, taking phone and walk-in rental bookings. | Book own cars without double-booking them, and keep cars earning, including on the way back. |
| **Fleet driver** | A driver employed by the company to drive its own cars. They have **no app account** and use a private trip link on their phone. | Trip details at a glance and one-tap updates, with no sign-up or password. |
| **Walk-in customer** | Someone who phones or visits the office to rent a car. They never use the app; the fleet manager books on their behalf. | A confirmed car, driver, time and price. |

---

## 3. Epic overview

| ID | Epic | Primary personas | Stories | Status |
|---|---|---|---|---|
| E01 | Account and access | Customer, Driver, Admin | 7 | Delivered |
| E02 | Profile management | Customer, Driver | 3 | Delivered |
| E03 | Driver onboarding and verification | Driver, Admin | 4 | Delivered |
| E04 | Vehicle management | Driver, Admin | 5 | Delivered |
| E05 | Driver availability | Driver | 3 | Delivered |
| E06 | Ride booking (customer) | Customer | 7 | Delivered |
| E07 | Ride dispatch and trip lifecycle (driver) | Driver | 6 | Delivered |
| E08 | Fare management | Admin, Customer | 4 | Delivered |
| E09 | Payments | Customer, Driver, Admin | 4 | Delivered |
| E10 | Ratings and feedback | Customer, Driver, Admin | 4 | Delivered |
| E11 | Admin dashboard and operations | Admin | 5 | Delivered |
| E12 | Own fleet: cars and drivers | Fleet manager | 5 | Delivered |
| E13 | Own fleet: rental bookings | Fleet manager, Walk-in customer | 7 | Delivered |
| E14 | Trip types and driver trip link | Fleet manager, Fleet driver | 6 | Delivered |
| E15 | Returning-empty alerts and return-leg sales | Fleet manager, Fleet driver | 5 | Delivered |
| E16 | Maps and location | Customer, Fleet manager | 4 | Delivered |
| E17 | Platform quality (non-functional) | All | 6 | Delivered |
| E18 | Future enhancements | All | 12 | Backlog |

---

## 4. Epics and user stories

### E01 Account and access

**Goal:** let every role sign up or sign in securely and reach only the parts of the product meant for them.
**Synopsis reference:** §6.1 Authentication and Authorization.

#### US-01.01 Register as a customer
*As a* customer, *I want* to create an account with my name, email, phone and password, *so that* I can book rides.

**Acceptance criteria**
- Name is 2–100 characters, email is valid, and phone is 10–15 digits with an optional leading `+`.
- Password is 8–72 characters and contains at least one letter and one number.
- Email and phone must each be unique; a duplicate shows a clear "already registered" message.
- On success, I am signed in and taken to the customer home page.

Priority: Must · Status: Delivered

#### US-01.02 Register as a driver
*As a* driver, *I want* to sign up with my driving licence details, *so that* I can apply to drive on the platform.

**Acceptance criteria**
- All customer registration rules apply.
- Licence number is required (5–40 characters) and must be unique across drivers.
- If a licence expiry date is given, it cannot be in the past.
- The new driver starts as **Pending verification** and **Offline**, and cannot take rides until verified (see E03).

Priority: Must · Status: Delivered

#### US-01.03 Sign in
*As a* registered user, *I want* to sign in with my email and password, *so that* I can use my account.

**Acceptance criteria**
- Correct credentials return a session (JWT) and open the home page for my role.
- Wrong credentials show one generic error that doesn't reveal which field was wrong.
- A **blocked** account cannot sign in and sees "Your account has been suspended. Please contact support."
- Sign-in attempts are rate-limited to 30 per 15 minutes.

Priority: Must · Status: Delivered

#### US-01.04 Sign out
*As a* signed-in user, *I want* to sign out, *so that* nobody else can use my session on a shared device.

**Acceptance criteria**
- Signing out removes the stored token and returns me to the public site.
- Protected pages redirect to sign-in afterwards.

Priority: Must · Status: Delivered

#### US-01.05 Change password
*As a* signed-in user, *I want* to change my password, *so that* I can keep my account secure.

**Acceptance criteria**
- I must enter my current password correctly.
- The new password follows the password rules and must differ from the current one.

Priority: Should · Status: Delivered

#### US-01.06 Role-based access
*As the* platform, *I want* each role to reach only its own pages and APIs, *so that* data and controls are protected.

**Acceptance criteria**
- Customer, driver and admin areas are separated in both the UI and the API.
- Calling another role's API returns **403 Forbidden**; a missing or invalid token returns **401**.
- A user blocked while signed in loses access on their next request, because the account is re-checked on every request.

Priority: Must · Status: Delivered

#### US-01.07 Demo accounts for evaluation
*As an* evaluator, *I want* one-click demo sign-in for each role, *so that* I can explore the product quickly.

**Acceptance criteria**
- Seeded admin, customer and verified driver accounts exist after `npm run db:seed`.
- The sign-in page has one-click buttons that fill in each demo account.

Priority: Could · Status: Delivered

---

### E02 Profile management

**Goal:** let users keep their personal details accurate.
**Synopsis reference:** §6.2 Customer Management, §6.3 Driver Management.

#### US-02.01 View and edit my profile
*As a* customer or driver, *I want* to view and update my name and phone number, *so that* drivers, riders and staff can reach me.

**Acceptance criteria**
- Updated details are saved and shown immediately.
- A phone number already used by another account is rejected with a clear message.

Priority: Must · Status: Delivered

#### US-02.02 Manage driver licence details
*As a* driver, *I want* to update my licence number and expiry date, *so that* my verification record stays current.

**Acceptance criteria**
- The licence number must stay unique across drivers.
- The expiry date can be set or cleared.

Priority: Should · Status: Delivered

#### US-02.03 See my booking history
*As a* customer, *I want* a list of my current and past rides, *so that* I can check details and receipts.

**Acceptance criteria**
- Rides are listed newest first with status, route, fare and date, and can be filtered and paged.
- Opening a ride shows its full details: timeline, driver, vehicle, fare breakdown and payment status.

Priority: Must · Status: Delivered

---

### E03 Driver onboarding and verification

**Goal:** only drivers checked by the company can carry passengers.
**Synopsis reference:** §6.3 Driver Management, §5 Administrator.

#### US-03.01 Review pending drivers
*As an* administrator, *I want* a list of drivers filtered by verification status and availability, *so that* I can process applications quickly.

**Acceptance criteria**
- Filters: Pending, Verified, Rejected, and availability (Online, Offline, On trip). Search by name, email or phone.
- Each row shows licence details, vehicles, rating and ride count.

Priority: Must · Status: Delivered

#### US-03.02 Verify or reject a driver
*As an* administrator, *I want* to approve or reject a driver with a note, *so that* only suitable drivers carry passengers.

**Acceptance criteria**
- Status changes to **Verified** or **Rejected**, the time of the decision is recorded, and the optional note is saved.
- A driver cannot be rejected while **On trip**; I'm asked to try again after the ride.
- Rejecting a driver also takes them offline.

Priority: Must · Status: Delivered

#### US-03.03 Unverified drivers can't work
*As the* platform, *I want* unverified drivers kept out of the ride flow, *so that* riders are protected.

**Acceptance criteria**
- An unverified driver cannot go online or accept rides, and sees "Your account must be verified by an administrator…".

Priority: Must · Status: Delivered

#### US-03.04 See my verification status
*As a* driver, *I want* to see whether I'm pending, verified or rejected, and why, *so that* I know what to do next.

**Acceptance criteria**
- The driver dashboard shows the current status and any administrator note.

Priority: Should · Status: Delivered

---

### E04 Vehicle management

**Goal:** every ride is matched to a registered, roadworthy vehicle.
**Synopsis reference:** §6.3 Vehicle registration and management.

#### US-04.01 Add a vehicle
*As a* driver, *I want* to register my vehicle, *so that* riders know what will pick them up.

**Acceptance criteria**
- Required: make, model, year, colour, plate number, category and seats.
- The year must be within the last 20 years (or next year). Seats: 2–8. Categories: **Mini**, **Sedan**, **SUV**.
- The plate number is unique across the platform.

Priority: Must · Status: Delivered

#### US-04.02 Choose my active vehicle
*As a* driver with more than one vehicle, *I want* to mark one as active, *so that* riders see the right car.

**Acceptance criteria**
- Exactly one vehicle per driver can be active.
- Vehicles cannot be switched during a trip.

Priority: Must · Status: Delivered

#### US-04.03 Edit or remove a vehicle
*As a* driver, *I want* to correct or delete a vehicle, *so that* my list stays accurate.

**Acceptance criteria**
- Edits follow the same rules as adding.
- The active vehicle cannot be removed while I am online; I'm asked to go offline first.

Priority: Should · Status: Delivered

#### US-04.04 Vehicle register for admins
*As an* administrator, *I want* to see, search, edit and remove every registered vehicle, *so that* I can keep the register clean.

**Acceptance criteria**
- Filters by category and active state; search by plate, model or driver.
- Each row shows its owner (driver name).

Priority: Must · Status: Delivered

#### US-04.05 Vehicle categories
*As a* customer, *I want* vehicles grouped into Mini, Sedan and SUV, *so that* I know what to expect.

**Acceptance criteria**
- The category is captured for every vehicle and shown wherever the vehicle appears.

Priority: Could · Status: Delivered. Listed as a future enhancement in the synopsis; delivered early.

---

### E05 Driver availability

**Goal:** ride requests reach only drivers who can actually take them.
**Synopsis reference:** §6.3 Availability management.

#### US-05.01 Go online or offline
*As a* driver, *I want* to switch between Online and Offline, *so that* I only get requests when I'm working.

**Acceptance criteria**
- Going online requires a **Verified** account and an **active vehicle**; each missing requirement gives its own message.
- Availability cannot be changed in the middle of a trip.

Priority: Must · Status: Delivered

#### US-05.02 On-trip status is automatic
*As the* platform, *I want* a driver's status to become **On trip** when they accept a ride and return to **Online** when the ride ends, *so that* busy drivers aren't offered new rides.

**Acceptance criteria**
- Accepting sets On trip. Completing or cancelling the ride restores Online.

Priority: Must · Status: Delivered

#### US-05.03 Driver dashboard
*As a* driver, *I want* a dashboard with today's rides and earnings, totals, cash still to collect, and my rating, *so that* I can track my work.

**Acceptance criteria**
- Shows total rides, rides today, total earnings, earnings today, pending cash collection, average rating and rating count.
- It refreshes periodically without a page reload.

Priority: Should · Status: Delivered

---

### E06 Ride booking (customer)

**Goal:** a rider can book a taxi in under a minute, knowing the fare before confirming.
**Synopsis reference:** §6.4 Taxi Booking Management, §5 Customer.

#### US-06.01 Choose pickup and drop-off
*As a* customer, *I want* to set pickup and drop-off by searching an address, tapping the map or using my current location, *so that* the driver comes to the right place.

**Acceptance criteria**
- Address search suggests places as I type (3+ characters).
- Tapping the map sets the active field and fills in the nearest address.
- **Use my current location** fills in the pickup from the device's GPS.
- A **Swap** button exchanges pickup and drop-off.
- Both points are shown on the map with a route line.

Priority: Must · Status: Delivered

#### US-06.02 See the estimated fare before booking
*As a* customer, *I want* to see the distance, estimated time and fare before I confirm, *so that* there are no surprises.

**Acceptance criteria**
- The estimate updates as soon as both points are set (rules in E08).
- Trips shorter than 0.2 km or longer than 300 km cannot be booked, and the reason is shown.

Priority: Must · Status: Delivered

#### US-06.03 Request a ride
*As a* customer, *I want* to request a ride with one tap, *so that* nearby drivers can accept it.

**Acceptance criteria**
- A booking is created as **Requested** with a reference number in the form `SC-YYMMDD-XXXXX`.
- The fare is snapshotted onto the booking, so later fare changes don't affect it.
- I can have only **one ride in progress**; a second request shows "You already have a ride in progress…".

Priority: Must · Status: Delivered

#### US-06.04 Track my ride
*As a* customer, *I want* to see live status (finding a driver, driver on the way, driver arrived, on trip, completed), *so that* I know what's happening.

**Acceptance criteria**
- Status refreshes automatically while the ride is active (polling in v1).
- Once accepted, I see the driver's name, phone, rating and vehicle.

Priority: Must · Status: Delivered

#### US-06.05 Cancel a ride
*As a* customer, *I want* to cancel before the trip starts, *so that* I'm not committed if my plans change.

**Acceptance criteria**
- Cancelling is allowed while **Requested**, **Accepted** or **Arrived**, with an optional reason.
- A **Started** ride cannot be cancelled by the customer.
- The cancellation records who cancelled and when; an assigned driver becomes available again.

Priority: Must · Status: Delivered

#### US-06.06 Unanswered requests expire
*As a* customer, *I want* a request nobody accepts to be closed automatically, *so that* I'm not left waiting forever.

**Acceptance criteria**
- A request with no driver after **15 minutes** is cancelled automatically, and I can book again.

Priority: Should · Status: Delivered

#### US-06.07 View ride and payment details
*As a* customer, *I want* to open any ride and see its fare breakdown and payment status, *so that* I can keep my records.

**Acceptance criteria**
- Ride details show the route, timeline timestamps, the fare snapshot (base fare, per-km rate, distance, estimate, final fare) and the payment status.

Priority: Must · Status: Delivered

---

### E07 Ride dispatch and trip lifecycle (driver)

**Goal:** the right driver gets each ride and moves it cleanly from request to completion.
**Synopsis reference:** §6.4 Driver assignment and ride status management.

#### US-07.01 See incoming ride requests
*As an* online driver, *I want* a live list of open ride requests, *so that* I can pick one up.

**Acceptance criteria**
- The list refreshes every 5 seconds and shows pickup, drop-off, distance and fare.
- Requests I declined don't reappear for me.

Priority: Must · Status: Delivered

#### US-07.02 Accept a ride (first to accept wins)
*As a* driver, *I want* to accept a request, *so that* the ride is mine.

**Acceptance criteria**
- To accept, I must be verified, online and have an active vehicle, and must not already have a ride in progress.
- If two drivers accept at the same moment, only the first succeeds (enforced in the database). The other sees "This ride was just accepted by another driver".
- An expired request cannot be accepted.

Priority: Must · Status: Delivered

#### US-07.03 Decline a ride
*As a* driver, *I want* to decline a request I can't take, *so that* it disappears from my list.

**Acceptance criteria**
- Only **Requested** rides can be declined. The ride stays open for other drivers.

Priority: Should · Status: Delivered

#### US-07.04 Update trip progress
*As a* driver, *I want* to mark **Arrived**, **Started** and **Completed**, *so that* the rider and the office see progress.

**Acceptance criteria**
- Only valid next steps are allowed: Accepted → Arrived → Started → Completed. Invalid jumps are rejected.
- Each step records its timestamp.
- Completing the ride creates the payment record (E09) and updates my ride count.

Priority: Must · Status: Delivered

#### US-07.05 View pickup and destination
*As a* driver, *I want* to see the rider's pickup and destination on a map with contact details, *so that* I can reach them.

**Acceptance criteria**
- The active ride shows both points on the map and the rider's name and phone.

Priority: Must · Status: Delivered

#### US-07.06 Ride history
*As a* driver, *I want* a history of my rides, *so that* I can review my past work.

**Acceptance criteria**
- Rides are listed with status, date, route and fare, and can be filtered by status and date range.

Priority: Should · Status: Delivered

---

### E08 Fare management

**Goal:** fares are fair, predictable and controlled centrally.
**Synopsis reference:** §6.5 Fare Calculation.

#### US-08.01 Calculate the estimated fare
*As the* platform, *I want* to estimate distance and price from coordinates, *so that* every rider is quoted the same way.

**Acceptance criteria**
- Distance uses the Haversine (straight-line) formula between pickup and drop-off.
- Fare = **max(base fare + distance × per-km rate, minimum fare)**, rounded to 2 decimals.
- Estimated duration assumes an average city speed of 28 km/h.
- The same formula is used by the API and the UI preview.

Priority: Must · Status: Delivered

#### US-08.02 Manage fare rules
*As an* administrator, *I want* to create, edit and delete fare rules (name, base fare, per-km rate, minimum fare), *so that* I can adjust pricing.

**Acceptance criteria**
- Only one rule is **active** at a time; activating one deactivates the rest.
- The active rule cannot be deleted.
- Booking is blocked with "Ride pricing is not configured yet" if no rule is active.

Priority: Must · Status: Delivered

#### US-08.03 Fare snapshot on every booking
*As an* administrator, *I want* changes to fares to apply only to new bookings, *so that* past rides and receipts never change.

**Acceptance criteria**
- Each booking stores its own distance, base fare, per-km rate and estimate.

Priority: Must · Status: Delivered

#### US-08.04 Preview a fare rule
*As an* administrator, *I want* a live preview while editing a rule, *so that* I can see its effect before saving.

**Acceptance criteria**
- The form shows sample fares for typical distances as values change.

Priority: Could · Status: Delivered

---

### E09 Payments

**Goal:** every completed ride has a payment record that is easy to settle and audit.
**Synopsis reference:** §6.6 Payment Management.

#### US-09.01 Create a payment when a ride completes
*As the* platform, *I want* a cash payment record created automatically on completion, *so that* nothing is missed.

**Acceptance criteria**
- Method: **Cash**. Status: **Pending**. Amount: the ride's final fare.

Priority: Must · Status: Delivered

#### US-09.02 Mark cash as collected
*As a* driver, *I want* to confirm I've collected the cash, *so that* the ride is settled.

**Acceptance criteria**
- Drivers can only mark **cash** payments as **Paid**.
- A payment that's already settled cannot be changed again.

Priority: Must · Status: Delivered

#### US-09.03 Payment history
*As a* customer or driver, *I want* my payment history, *so that* I can see what I paid or earned.

**Acceptance criteria**
- Lists amount, method, status and ride reference, with filters and paging.
- For drivers, this is the **Earnings** page.

Priority: Should · Status: Delivered

#### US-09.04 Payment oversight
*As an* administrator, *I want* to see all payments and update their status, *so that* I can reconcile and resolve disputes.

**Acceptance criteria**
- Filters by status (Pending, Paid, Failed, Refunded) and method.
- Status changes are recorded with a timestamp.

Priority: Must · Status: Delivered

---

### E10 Ratings and feedback

**Goal:** riders' experience drives driver quality.
**Synopsis reference:** §6.8 Ratings and Feedback.

#### US-10.01 Rate my driver
*As a* customer, *I want* to rate my driver from 1 to 5 stars with optional written feedback, *so that* good service is recognised.

**Acceptance criteria**
- Only **completed** rides can be rated, and each ride only **once**.
- Feedback is optional, up to 1,000 characters.

Priority: Must · Status: Delivered

#### US-10.02 Average rating
*As the* platform, *I want* each driver's average rating recalculated after every review, *so that* it's always current.

**Acceptance criteria**
- The average (2 decimals) and the rating count update in the same transaction as the review.

Priority: Must · Status: Delivered

#### US-10.03 See my ratings
*As a* driver, *I want* to see my reviews and a rating summary, *so that* I can improve.

**Acceptance criteria**
- Shows the average, the total count, a breakdown by star rating, and individual comments.

Priority: Should · Status: Delivered

#### US-10.04 Review oversight
*As an* administrator, *I want* to browse all ratings and feedback, *so that* I can act on poor service.

**Acceptance criteria**
- Filters by star rating and by driver.

Priority: Should · Status: Delivered

---

### E11 Admin dashboard and operations

**Goal:** operations staff can see the business at a glance and act on any account or booking.
**Synopsis reference:** §6.7 Admin Dashboard, §5 Administrator.

#### US-11.01 Operations dashboard
*As an* administrator, *I want* a dashboard of key numbers and trends, *so that* I know how the platform is doing.

**Acceptance criteria**
- **Totals:** customers; drivers (verified, pending, online); vehicles; bookings (active, completed, cancelled); revenue; pending payments; average rating.
- **Breakdowns:** bookings by status, a daily trend of bookings, completions and revenue (default: last 7 days), top drivers, and the rating distribution.
- The most recent bookings are listed.
- The dashboard refreshes every minute.

Priority: Must · Status: Delivered

#### US-11.02 Manage customer accounts
*As an* administrator, *I want* to search customers and block or unblock them, *so that* I can deal with abuse.

**Acceptance criteria**
- Blocking takes effect on the user's next request.
- I cannot change the status of my own account.

Priority: Must · Status: Delivered

#### US-11.03 Manage all bookings
*As an* administrator, *I want* to see and filter every booking, *so that* I can monitor rides and support customers.

**Acceptance criteria**
- Filters by status and date range; search by reference, customer or driver.
- Each booking opens its full details.

Priority: Must · Status: Delivered

#### US-11.04 Cancel any ride, including a started one
*As an* administrator, *I want* to cancel any ride with a reason, *so that* I can handle incidents.

**Acceptance criteria**
- Admins can also cancel a **Started** ride.
- The cancellation records the reason, the role that cancelled it, and the time.

Priority: Should · Status: Delivered

#### US-11.05 Manage drivers and vehicles
*As an* administrator, *I want* driver and vehicle management in the admin panel, *so that* the platform's supply stays healthy.

**Acceptance criteria**
- Covered by US-03.01, US-03.02 and US-04.04.

Priority: Must · Status: Delivered

---

### E12 Own fleet: cars and drivers

**Goal:** the company can manage its **own** cars and employed drivers separately from the partner marketplace.
**Context:** the company owns a small fleet (for example, 4 cars) and employs its own drivers. They must never appear in the customer or partner-driver flows.

#### US-12.01 Register an own-fleet car
*As a* fleet manager, *I want* to add the cars the company owns, *so that* I can rent them out.

**Acceptance criteria**
- Same vehicle fields and rules as E04 (make, model, year, colour, unique plate, category, seats).
- I can set a **default driver** for the car.
- Fleet cars don't appear in the marketplace vehicle list or the customer booking flow.

Priority: Must · Status: Delivered

#### US-12.02 Register an own-fleet driver
*As a* fleet manager, *I want* to add our drivers with name, phone, licence number, licence expiry and notes, *so that* I can assign them to bookings.

**Acceptance criteria**
- Phone and licence number are unique among fleet drivers.
- Fleet drivers have **no login**; they use trip links (E14).
- The list shows each driver's licence status (valid or expired) and how many cars they drive by default.

Priority: Must · Status: Delivered

#### US-12.03 Deactivate instead of delete
*As a* fleet manager, *I want* to mark a car or driver inactive, *so that* history is kept while they're out of service.

**Acceptance criteria**
- Inactive cars and drivers can't be chosen for new bookings.
- A car or driver with **upcoming confirmed or ongoing bookings** can't be deactivated until those are moved or cancelled.

Priority: Must · Status: Delivered

#### US-12.04 Delete safely
*As a* fleet manager, *I want* to delete a car or driver added by mistake, *so that* lists stay clean.

**Acceptance criteria**
- Only cars and drivers with **no booking history** can be deleted; otherwise I'm told to deactivate them instead.

Priority: Should · Status: Delivered

#### US-12.05 Search and filter the fleet
*As a* fleet manager, *I want* to search and filter cars and drivers, *so that* I can find one quickly.

**Acceptance criteria**
- Cars can be searched by plate, make or model and filtered by category. Drivers can be searched by name, phone or licence and filtered by active state.

Priority: Could · Status: Delivered

---

### E13 Own fleet: rental bookings

**Goal:** the fleet manager can book an own car with its driver for a phone or walk-in customer in under a minute, with no chance of double-booking.

#### US-13.01 Book a fleet car for a walk-in customer
*As a* fleet manager, *I want* to create a rental with the customer's name and phone, the car, the driver, From and To locations and a price, *so that* the customer has a confirmed car.

**Acceptance criteria**
- The customer needs no account; name (2–100 characters) and phone are entered by hand.
- The driver defaults to the car's default driver and can be changed.
- I enter the price myself (greater than 0).
- The booking gets a reference number in the form `FL-YYMMDD-XXXXX` and starts as **Confirmed**.

Priority: Must · Status: Delivered

#### US-13.02 Today or tomorrow only
*As a* fleet manager, *I want* bookings limited to **today or tomorrow**, *so that* the schedule stays short-term and manageable.

**Acceptance criteria**
- The form offers only Today and Tomorrow.
- The API rejects any other date with "Bookings can only be made for today or tomorrow".
- "Today" is determined in the fleet time zone (India Standard Time).

Priority: Must · Status: Delivered

#### US-13.03 Full day or time slot
*As a* fleet manager, *I want* to book a car for the whole day or for a start and end time, *so that* I can fit short trips around each other.

**Acceptance criteria**
- A **Full day** booking holds the car and driver for the entire date.
- A **Time slot** needs both times, the end after the start on the same day. For today, the start must still be in the future.

Priority: Must · Status: Delivered

#### US-13.04 No double booking
*As a* fleet manager, *I want* the system to stop overlapping bookings, *so that* a car or driver is never promised twice.

**Acceptance criteria**
- A full-day booking clashes with any other booking that day. Two time slots clash only if they overlap; back-to-back slots, such as 12:00–15:00 then 15:00–16:00, are allowed.
- The check is made for the **car** and for the **driver** separately, so one driver can't be on two cars at once.
- The form shows each car as **Free** or **Booked (time)**.
- The server re-checks while holding a lock, so two staff booking at the same moment cannot both succeed. A clash returns the conflicting booking's reference.
- Cancelled and completed bookings don't block anything.

Priority: Must · Status: Delivered

#### US-13.05 Day schedule
*As a* fleet manager, *I want* a Today / Tomorrow timeline with one row per car, *so that* I can see free time at a glance and book from it.

**Acceptance criteria**
- Each row shows the car, its default driver and colour-coded booking blocks on a 24-hour bar. On mobile, these appear as chips.
- A **Book** button on each row opens the form with that car selected; it's disabled when the car is booked for the full day.
- Clicking a confirmed booking opens it for editing.

Priority: Should · Status: Delivered

#### US-13.06 Edit a confirmed booking
*As a* fleet manager, *I want* to change customer details, route, price, time, car or driver, *so that* I can handle changes.

**Acceptance criteria**
- Only **Confirmed** bookings can be edited.
- Changing the date, time, car, driver or trip type re-runs the date rules and conflict checks, ignoring the booking itself. Changing only text or the price does not.

Priority: Must · Status: Delivered

#### US-13.07 Run and close bookings
*As a* fleet manager, *I want* to start, complete or cancel a booking, *so that* the schedule reflects reality.

**Acceptance criteria**
- Allowed status flow: Confirmed → On trip → Completed, and Confirmed or On trip → Cancelled.
- A booking for a later date can't be started yet.
- Cancelling takes an optional reason and frees the car and driver.
- The bookings list can be filtered by status and searched by reference, customer, phone, address or plate. An **All dates** view shows history.

Priority: Must · Status: Delivered

---

### E14 Trip types and driver trip link

**Goal:** every fleet booking is clearly one-way or a round trip, and fleet drivers can report progress from their phone without an account.

#### US-14.01 One-way or round trip
*As a* fleet manager, *I want* to mark a booking as **One way** or **Round trip**, *so that* the driver and office know whether the car comes back with the customer.

**Acceptance criteria**
- One way is the default.
- The trip type is shown in the bookings list, on the schedule and on the driver's page.

Priority: Must · Status: Delivered

#### US-14.02 Round-trip return time
*As a* fleet manager, *I want* to enter when the customer leaves the destination to come back, *so that* the driver knows when to wait and return.

**Acceptance criteria**
- A round trip requires a return time.
- For a time slot, the return time must be between the start and end times. For today, it must be in the future.
- The schedule shows a marker at the return time.

Priority: Must · Status: Delivered

#### US-14.03 Private trip link for the driver
*As a* fleet driver, *I want* a link that opens my trip on my phone without signing in, *so that* I can see what to do and report progress.

**Acceptance criteria**
- Every booking has a unique, hard-to-guess link (`/trip/<token>`).
- The page shows the car, customer name with a **Call** button, pickup and drop with **Map** links, date and time, trip type and return time.
- It **never** shows the price, internal notes or other admin data.

Priority: Must · Status: Delivered

#### US-14.04 Send the link to the driver
*As a* fleet manager, *I want* to copy the trip link or send it on WhatsApp, *so that* the driver gets it instantly.

**Acceptance criteria**
- **Copy link** puts the full URL on the clipboard.
- **Send on WhatsApp** opens WhatsApp with the driver's number and a ready-made message (trip details plus link). No paid messaging service is used.

Priority: Must · Status: Delivered

#### US-14.05 Report trip progress with one tap
*As a* fleet driver, *I want* one big button for my next step, *so that* updating the office is effortless.

**Acceptance criteria**
- One way: **Start trip → Customer dropped → Reached base**.
- Round trip: **Start trip → Reached destination → Trip complete**.
- Steps that end the ride (Customer dropped, Trip complete) ask for a second tap to confirm.
- A future-dated trip shows "The Start button will appear on that day".
- Out-of-order or repeated steps are rejected.

Priority: Must · Status: Delivered

#### US-14.06 Keep links safe
*As a* fleet manager, *I want* trip links to stop working when they're no longer needed, *so that* old links can't be misused.

**Acceptance criteria**
- A link expires at the end of the day after the booking date and shows "This trip link has expired".
- A cancelled booking's link shows "This booking was cancelled".
- An unknown link shows "This trip link is not valid".
- Requests through trip links are rate-limited to 30 per minute.
- The API can issue a new link, which immediately disables the old one.

Priority: Must · Status: Delivered. A **Regenerate link** button in the admin UI is in the backlog (US-18.12).

---

### E15 Returning-empty alerts and return-leg sales

**Goal:** when a car drops a one-way customer, the office knows immediately and can fill the empty drive back with a paying customer.

#### US-15.01 Detect an empty return
*As the* platform, *I want* a completed **one-way** trip to mark the car as **Returning empty**, *so that* the office can act.

**Acceptance criteria**
- Triggered when the driver taps **Customer dropped**, or when the fleet manager marks a one-way booking **Completed**. Both use the same rule.
- Round trips never trigger it.

Priority: Must · Status: Delivered

#### US-15.02 Alert the office
*As a* fleet manager, *I want* an in-app alert when a car starts returning empty, *so that* I can find it a return customer quickly.

**Acceptance criteria**
- A bell in the admin header shows the unread count.
- A popup appears within about **20 seconds** without refreshing, for example "Returning empty: DL3CFL0002 (Suresh Yadav)", with a **View** action.
- The alert message names the driver, customer, drop location and drop time.
- Alerts can be opened, marked read one by one, or all marked read.

Priority: Must · Status: Delivered

#### US-15.03 Returning-empty list
*As a* fleet manager, *I want* a list of every car currently returning empty, *so that* nothing slips through.

**Acceptance criteria**
- A highlighted **Returning empty** card at the top of Fleet bookings lists each car with its driver, where it's empty and how long ago it dropped.
- It has two actions: **Book return customer** and **Back at base**.

Priority: Must · Status: Delivered

#### US-15.04 Sell the return leg
*As a* fleet manager, *I want* the booking form pre-filled for the trip back, *so that* I can confirm a return customer in seconds.

**Acceptance criteria**
- The form is pre-filled with the same car and driver, **From** = the drop location, **To** = the original pickup, today, and a time slot starting at the next half hour.
- Saving links the two bookings. The original shows **Return booked** with the new reference, and its alert is marked read.
- A second return booking for the same trip is rejected.
- If the return booking is cancelled, the original goes back to **Returning empty**.

Priority: Must · Status: Delivered

#### US-15.05 Close the loop at base
*As a* fleet driver or fleet manager, *I want* to mark the car **Back at base**, *so that* it leaves the returning-empty list.

**Acceptance criteria**
- Available from the driver's link (**Reached base**) and from the admin card.
- The alert is marked read. Repeating the action is rejected.

Priority: Must · Status: Delivered

---

### E16 Maps and location

**Goal:** locations are quick to enter and accurate for India, with no hard-coded home city.

#### US-16.01 Start from where I am
*As a* customer or fleet manager, *I want* maps and suggestions to start from my location, *so that* nearby places come first.

**Acceptance criteria**
- The browser asks for location once per page load.
- If allowed: the booking map opens at the user's location, and address suggestions favour nearby places.
- If denied or unavailable: the map shows **all of India** and no city is preferred. There is **no default city**.
- Location is used only to centre and rank; it never fills a field without the user asking.

Priority: Must · Status: Delivered

#### US-16.02 India-only address search
*As a* user, *I want* suggestions limited to India, *so that* I don't pick a foreign place by mistake.

**Acceptance criteria**
- Search is restricted to the countries in `NEXT_PUBLIC_GEOCODER_COUNTRIES` (default `in`; empty means worldwide).
- Outstation destinations such as Agra, Jaipur and Mumbai remain searchable.

Priority: Must · Status: Delivered

#### US-16.03 Typed addresses are accepted
*As a* fleet manager, *I want* to type an address that isn't in the suggestions, *so that* local landmarks and gate numbers still work.

**Acceptance criteria**
- Free text is saved as the address when no suggestion is picked; coordinates are then left empty.

Priority: Should · Status: Delivered

#### US-16.04 Drop suggestions near the pickup
*As a* fleet manager, *I want* drop-off suggestions to favour the area around the chosen pickup, *so that* local trips are faster to enter.

**Acceptance criteria**
- Once the pickup has coordinates, To suggestions are ranked around it. Otherwise they are ranked around the user's location.

Priority: Could · Status: Delivered

---

### E17 Platform quality (non-functional)

**Goal:** the platform is secure, reliable and easy to maintain.
**Synopsis reference:** §11 Non-Functional Requirements.

#### US-17.01 Secure by default
*As the* business, *I want* industry-standard protections, *so that* user data and accounts are safe.

**Acceptance criteria**
- Passwords are hashed with bcrypt and never returned by any API.
- JWTs are signed and checked for the issuer.
- Requests pass through security headers (helmet) and a CORS allow-list.
- General API traffic is limited to 300 requests per minute per IP, with stricter limits on sign-in and trip links.

Priority: Must · Status: Delivered

#### US-17.02 Consistent data
*As the* business, *I want* multi-step changes to succeed or fail as a whole, *so that* records never contradict each other.

**Acceptance criteria**
- Booking creation, ride acceptance, cancellation, review creation, trip completion with its alert, and return-leg linking all run in database transactions.
- Uniqueness is enforced by database constraints.

Priority: Must · Status: Delivered

#### US-17.03 Validated input, clear errors
*As a* user or integrator, *I want* invalid requests rejected with field-level messages, *so that* I know what to fix.

**Acceptance criteria**
- Every request body, query and path is validated (zod).
- Errors use one format (`success`, `message`, `code`, optional field `errors`) with correct HTTP status codes (400, 401, 403, 404, 409, 410, 422, 429).

Priority: Must · Status: Delivered

#### US-17.04 Documented API
*As a* developer, *I want* interactive API documentation, *so that* I can integrate and test quickly.

**Acceptance criteria**
- Swagger UI is at `/api/docs` and the raw spec at `/api/docs.json`; every endpoint is described.

Priority: Should · Status: Delivered

#### US-17.05 Maintainable codebase
*As a* developer, *I want* shared types and clear layering, *so that* changes are safe and quick.

**Acceptance criteria**
- One shared package defines the models, DTOs and enums used by both the API and the web app; a DTO change breaks the build until the matching validation schema is updated.
- The API is layered as route → controller → service → repository, with dependency injection.

Priority: Should · Status: Delivered

#### US-17.06 Configurable locale
*As an* operator, *I want* currency, locale and map search settings in configuration, *so that* the product can serve other regions.

**Acceptance criteria**
- `NEXT_PUBLIC_CURRENCY`, `NEXT_PUBLIC_LOCALE`, `NEXT_PUBLIC_GEOCODER_URL` and `NEXT_PUBLIC_GEOCODER_COUNTRIES` change the behaviour without code changes.

Priority: Could · Status: Delivered

---

### E18 Future enhancements

**Goal:** a prioritised view of what's next. Items come from synopsis §12 and from product discussions. These stories are not yet built, so their acceptance criteria are draft and must be refined before development.

| ID | Story | Priority | Notes |
|---|---|---|---|
| US-18.01 | *As a* fleet manager, *I want* the driver's GPS position checked when they tap "Customer dropped", *so that* a drop reported far from the destination is flagged. | Should | Uses the browser's location and the existing distance formula; no paid service needed. Drop is allowed but flagged if more than about 500 m away or GPS is unavailable. |
| US-18.02 | *As a* customer, *I want* Google Maps address search, *so that* Indian addresses and landmarks are found more reliably. | Could | Needs a Google Maps Platform key with billing enabled; usage-based cost. |
| US-18.03 | *As a* customer, *I want* to see my driver's live position on the map, *so that* I know exactly when they'll arrive. | Should | Synopsis §12: live GPS tracking. |
| US-18.04 | *As the* platform, *I want* rides offered to the nearest available drivers first, *so that* pickups are faster. | Should | Synopsis §12: proximity-based allocation. |
| US-18.05 | *As any* user, *I want* instant updates without waiting for a refresh, *so that* the app feels live. | Should | Replace polling with Socket.IO (synopsis §12). |
| US-18.06 | *As a* customer, *I want* to pay online (UPI or card), *so that* I don't need cash. | Must (next) | Payment gateway integration; the payment model already supports the **Online** method. |
| US-18.07 | *As a* customer, *I want* to schedule a ride in advance, *so that* I can plan trips. | Should | Marketplace bookings are on-demand only today. Fleet bookings already allow today and tomorrow. |
| US-18.08 | *As a* customer, *I want* to apply a promo code, *so that* I get a discount. | Could | Synopsis §12. |
| US-18.09 | *As a* customer or driver, *I want* a mobile app, *so that* I get push notifications and background location. | Could | Synopsis §12. Also unlocks automatic drop detection for fleet drivers. |
| US-18.10 | *As a* fleet manager, *I want* returning-empty alerts by SMS, email or WhatsApp, *so that* I'm told even when the admin panel is closed. | Could | Needs a messaging provider. |
| US-18.11 | *As a* fleet manager, *I want* a fleet earnings report by car and driver, *so that* I can see which cars earn most. | Could | Data is already stored on fleet bookings. |
| US-18.12 | *As a* fleet manager, *I want* a **Regenerate link** button on a booking, *so that* I can replace a leaked trip link from the UI. | Could | The API endpoint already exists (`POST /fleet/bookings/:id/regenerate-link`). |

---

## 5. Traceability to the synopsis

| Synopsis section | Covered by |
|---|---|
| §4 Objectives: registration and login | E01 |
| §4 Objectives: pickup and destination; estimated fare | E06, E08, E16 |
| §4 Objectives: accept or reject; status updates | E07 |
| §4 Objectives: booking history | E02 (US-02.03), E07 (US-07.06) |
| §4 Objectives: ratings and feedback | E10 |
| §4 Objectives: cash payments | E09 |
| §4 Objectives: admin dashboard | E11 |
| §6.1 Authentication and Authorization | E01, E17 |
| §6.2 Customer Management | E02, E11 (US-11.02) |
| §6.3 Driver Management | E03, E04, E05 |
| §6.4 Taxi Booking Management | E06, E07 |
| §6.5 Fare Calculation | E08 |
| §6.6 Payment Management | E09, E18 (US-18.06) |
| §6.7 Admin Dashboard | E11 |
| §6.8 Ratings and Feedback | E10 |
| §11 Non-Functional Requirements | E17 |
| §12 Future Enhancements | E18; vehicle categories delivered early (US-04.05) |
| Beyond the synopsis (company's own fleet) | E12, E13, E14, E15, E16 |

---

## 6. Glossary

| Term | Meaning |
|---|---|
| **Marketplace ride** | An on-demand ride booked by a customer in the app and taken by a partner driver. Reference `SC-…`. |
| **Fleet booking** | A rental of one of the company's own cars, booked by the fleet manager for a walk-in or phone customer. Reference `FL-…`. |
| **Partner driver** | An independent driver with an app account and their own vehicle. |
| **Fleet driver** | A driver employed by the company to drive its own cars. They have no app account and use trip links. |
| **Trip link** | A private, expiring URL (`/trip/<token>`) that lets a fleet driver view their trip and report progress without signing in. |
| **One way / Round trip** | Whether the customer is only dropped off (one way) or brought back by the same car (round trip). |
| **Returning empty** | A car that has dropped a one-way customer and is driving back with no passenger. |
| **Return leg** | A new booking that fills a returning-empty car's trip back. |
| **Fare snapshot** | The distance and pricing copied onto a booking when it is created, so later fare-rule changes don't alter it. |
| **First to accept** | Rule that the first driver to accept a request gets the ride; others are told it's taken. |
| **Fleet time zone** | India Standard Time (IST). Defines "today" and "tomorrow" for fleet bookings and trip-link expiry. |
