# SwiftCab: Epics, Features and User Stories

| | |
|---|---|
| **Product** | SwiftCab Taxi Booking Management System |
| **Document** | Feature-wise backlog: Epic → Feature → User Story |
| **Version** | 1.0 |
| **Date** | 8 December 2026 |
| **Companion** | [Epics-and-User-Stories.md](Epics-and-User-Stories.md) (epic-wise view, personas, synopsis traceability and glossary) |
| **Audience** | Product owner, developers, QA, and anyone planning or testing a release |

---

## 1. About this document

This is the same backlog as the epic-wise document, arranged in three levels so it maps directly onto Jira or Azure DevOps:

```
EPIC      a large business capability                 E06 Ride booking
  FEATURE   a releasable piece of that capability       F06.5 Ride cancellation
    STORY     one user need with acceptance criteria      US-06.05 Cancel a ride
```

- **Story IDs and acceptance criteria are identical** in both documents. A story such as `US-13.04` means the same thing everywhere; when a rule changes, update both files in the same pull request.
- **Feature IDs** take the form `F<epic>.<number>`, for example `F13.4`.
- **Priority** uses MoSCoW: **Must**, **Should**, **Could**.
- **Status:** **Delivered** means built and tested in the current release. **Backlog** means planned but not yet built.

**Totals:** 18 epics, 70 features, 97 user stories (85 delivered, 12 in the backlog).

---

## 2. Feature index

| Feature | Name | Epic | Main users | Stories | Status |
|---|---|---|---|---|---|
| F01.1 | Registration | E01 Account and access | Customer, Driver | US-01.01, US-01.02 | Delivered |
| F01.2 | Sign-in and session | E01 | All | US-01.03, US-01.04, US-01.07 | Delivered |
| F01.3 | Password management | E01 | All | US-01.05 | Delivered |
| F01.4 | Role-based access control | E01 | All | US-01.06 | Delivered |
| F02.1 | Personal profile | E02 Profile management | Customer, Driver | US-02.01 | Delivered |
| F02.2 | Driver licence details | E02 | Driver | US-02.02 | Delivered |
| F02.3 | Booking history | E02 | Customer | US-02.03 | Delivered |
| F03.1 | Verification queue | E03 Driver onboarding | Admin | US-03.01 | Delivered |
| F03.2 | Verification decision | E03 | Admin | US-03.02, US-03.03 | Delivered |
| F03.3 | Verification status for drivers | E03 | Driver | US-03.04 | Delivered |
| F04.1 | Vehicle registration | E04 Vehicle management | Driver | US-04.01, US-04.05 | Delivered |
| F04.2 | Active vehicle | E04 | Driver | US-04.02 | Delivered |
| F04.3 | Vehicle maintenance | E04 | Driver | US-04.03 | Delivered |
| F04.4 | Admin vehicle register | E04 | Admin | US-04.04 | Delivered |
| F05.1 | Online / offline toggle | E05 Driver availability | Driver | US-05.01 | Delivered |
| F05.2 | Automatic trip status | E05 | Driver | US-05.02 | Delivered |
| F05.3 | Driver dashboard | E05 | Driver | US-05.03 | Delivered |
| F06.1 | Location selection | E06 Ride booking | Customer | US-06.01 | Delivered |
| F06.2 | Fare preview | E06 | Customer | US-06.02 | Delivered |
| F06.3 | Ride request | E06 | Customer | US-06.03, US-06.06 | Delivered |
| F06.4 | Ride tracking and details | E06 | Customer | US-06.04, US-06.07 | Delivered |
| F06.5 | Ride cancellation | E06 | Customer | US-06.05 | Delivered |
| F07.1 | Request queue | E07 Dispatch and trip lifecycle | Driver | US-07.01, US-07.03 | Delivered |
| F07.2 | Ride assignment | E07 | Driver | US-07.02 | Delivered |
| F07.3 | Trip progress | E07 | Driver | US-07.04, US-07.05 | Delivered |
| F07.4 | Driver ride history | E07 | Driver | US-07.06 | Delivered |
| F08.1 | Fare engine | E08 Fare management | Customer, Admin | US-08.01, US-08.03 | Delivered |
| F08.2 | Fare rule administration | E08 | Admin | US-08.02, US-08.04 | Delivered |
| F09.1 | Payment capture | E09 Payments | Driver | US-09.01, US-09.02 | Delivered |
| F09.2 | Payment history | E09 | Customer, Driver | US-09.03 | Delivered |
| F09.3 | Payment administration | E09 | Admin | US-09.04 | Delivered |
| F10.1 | Rider review | E10 Ratings and feedback | Customer | US-10.01 | Delivered |
| F10.2 | Driver rating score | E10 | Driver | US-10.02, US-10.03 | Delivered |
| F10.3 | Review oversight | E10 | Admin | US-10.04 | Delivered |
| F11.1 | Operations dashboard | E11 Admin operations | Admin | US-11.01 | Delivered |
| F11.2 | Customer account control | E11 | Admin | US-11.02 | Delivered |
| F11.3 | Booking oversight | E11 | Admin | US-11.03, US-11.04 | Delivered |
| F11.4 | Supply management | E11 | Admin | US-11.05 | Delivered |
| F12.1 | Fleet car register | E12 Own fleet: cars and drivers | Fleet manager | US-12.01 | Delivered |
| F12.2 | Fleet driver register | E12 | Fleet manager | US-12.02 | Delivered |
| F12.3 | Fleet record lifecycle | E12 | Fleet manager | US-12.03, US-12.04 | Delivered |
| F12.4 | Fleet search and filters | E12 | Fleet manager | US-12.05 | Delivered |
| F13.1 | Walk-in booking | E13 Own fleet: rental bookings | Fleet manager | US-13.01 | Delivered |
| F13.2 | Booking window | E13 | Fleet manager | US-13.02 | Delivered |
| F13.3 | Full day / time slot | E13 | Fleet manager | US-13.03 | Delivered |
| F13.4 | Double-booking protection | E13 | Fleet manager | US-13.04 | Delivered |
| F13.5 | Day schedule | E13 | Fleet manager | US-13.05 | Delivered |
| F13.6 | Booking changes and lifecycle | E13 | Fleet manager | US-13.06, US-13.07 | Delivered |
| F14.1 | Trip type | E14 Trip types and trip link | Fleet manager | US-14.01, US-14.02 | Delivered |
| F14.2 | Driver trip link | E14 | Fleet driver | US-14.03, US-14.06 | Delivered |
| F14.3 | Link sharing | E14 | Fleet manager | US-14.04 | Delivered |
| F14.4 | Driver trip actions | E14 | Fleet driver | US-14.05 | Delivered |
| F15.1 | Empty-return detection | E15 Returning-empty alerts | Platform | US-15.01 | Delivered |
| F15.2 | Admin alerts | E15 | Fleet manager | US-15.02 | Delivered |
| F15.3 | Returning-empty board | E15 | Fleet manager, Fleet driver | US-15.03, US-15.05 | Delivered |
| F15.4 | Return-leg booking | E15 | Fleet manager | US-15.04 | Delivered |
| F16.1 | Location-aware maps | E16 Maps and location | Customer, Fleet manager | US-16.01 | Delivered |
| F16.2 | Address search | E16 | Customer, Fleet manager | US-16.02, US-16.04 | Delivered |
| F16.3 | Free-text addresses | E16 | Fleet manager | US-16.03 | Delivered |
| F17.1 | Security | E17 Platform quality | All | US-17.01 | Delivered |
| F17.2 | Data integrity | E17 | All | US-17.02 | Delivered |
| F17.3 | Validation and errors | E17 | All | US-17.03 | Delivered |
| F17.4 | Developer experience | E17 | Developers | US-17.04, US-17.05 | Delivered |
| F17.5 | Configuration | E17 | Operators | US-17.06 | Delivered |
| F18.1 | Smart location | E18 Future enhancements | Customer, Fleet manager | US-18.01, US-18.02, US-18.03 | Backlog |
| F18.2 | Smart dispatch and real time | E18 | All | US-18.04, US-18.05 | Backlog |
| F18.3 | Payments and pricing | E18 | Customer | US-18.06, US-18.08 | Backlog |
| F18.4 | Advance booking | E18 | Customer | US-18.07 | Backlog |
| F18.5 | Mobile and notifications | E18 | All | US-18.09, US-18.10 | Backlog |
| F18.6 | Fleet insights and tools | E18 | Fleet manager | US-18.11, US-18.12 | Backlog |

---

## 3. Backlog by epic

### EPIC E01 Account and access

> Let every role sign up or sign in securely and reach only the parts of the product meant for them.

#### Feature F01.1 Registration
New customers and drivers create their own accounts. Drivers also provide licence details for verification.

##### US-01.01 Register as a customer · Must · Delivered
*As a* customer, *I want* to create an account with my name, email, phone and password, *so that* I can book rides.
- Name is 2–100 characters, email is valid, and phone is 10–15 digits with an optional leading `+`.
- Password is 8–72 characters and contains at least one letter and one number.
- Email and phone must each be unique; a duplicate shows a clear "already registered" message.
- On success, I am signed in and taken to the customer home page.

##### US-01.02 Register as a driver · Must · Delivered
*As a* driver, *I want* to sign up with my driving licence details, *so that* I can apply to drive on the platform.
- All customer registration rules apply.
- Licence number is required (5–40 characters) and must be unique across drivers.
- If a licence expiry date is given, it cannot be in the past.
- The new driver starts as **Pending verification** and **Offline**, and cannot take rides until verified.

#### Feature F01.2 Sign-in and session
Secure sign-in and sign-out for every role, plus demo access for evaluation.

##### US-01.03 Sign in · Must · Delivered
*As a* registered user, *I want* to sign in with my email and password, *so that* I can use my account.
- Correct credentials return a session (JWT) and open the home page for my role.
- Wrong credentials show one generic error that doesn't reveal which field was wrong.
- A **blocked** account cannot sign in and sees "Your account has been suspended. Please contact support."
- Sign-in attempts are rate-limited to 30 per 15 minutes.

##### US-01.04 Sign out · Must · Delivered
*As a* signed-in user, *I want* to sign out, *so that* nobody else can use my session on a shared device.
- Signing out removes the stored token and returns me to the public site.
- Protected pages redirect to sign-in afterwards.

##### US-01.07 Demo accounts for evaluation · Could · Delivered
*As an* evaluator, *I want* one-click demo sign-in for each role, *so that* I can explore the product quickly.
- Seeded admin, customer and verified driver accounts exist after `npm run db:seed`.
- The sign-in page has one-click buttons that fill in each demo account.

#### Feature F01.3 Password management

##### US-01.05 Change password · Should · Delivered
*As a* signed-in user, *I want* to change my password, *so that* I can keep my account secure.
- I must enter my current password correctly.
- The new password follows the password rules and must differ from the current one.

#### Feature F01.4 Role-based access control

##### US-01.06 Role-based access · Must · Delivered
*As the* platform, *I want* each role to reach only its own pages and APIs, *so that* data and controls are protected.
- Customer, driver and admin areas are separated in both the UI and the API.
- Calling another role's API returns **403 Forbidden**; a missing or invalid token returns **401**.
- A user blocked while signed in loses access on their next request.

---

### EPIC E02 Profile management

> Let users keep their personal details accurate and see their history.

#### Feature F02.1 Personal profile

##### US-02.01 View and edit my profile · Must · Delivered
*As a* customer or driver, *I want* to view and update my name and phone number, *so that* drivers, riders and staff can reach me.
- Updated details are saved and shown immediately.
- A phone number already used by another account is rejected with a clear message.

#### Feature F02.2 Driver licence details

##### US-02.02 Manage driver licence details · Should · Delivered
*As a* driver, *I want* to update my licence number and expiry date, *so that* my verification record stays current.
- The licence number must stay unique across drivers.
- The expiry date can be set or cleared.

#### Feature F02.3 Booking history

##### US-02.03 See my booking history · Must · Delivered
*As a* customer, *I want* a list of my current and past rides, *so that* I can check details and receipts.
- Rides are listed newest first with status, route, fare and date, and can be filtered and paged.
- Opening a ride shows its full details: timeline, driver, vehicle, fare breakdown and payment status.

---

### EPIC E03 Driver onboarding and verification

> Only drivers checked by the company can carry passengers.

#### Feature F03.1 Verification queue

##### US-03.01 Review pending drivers · Must · Delivered
*As an* administrator, *I want* a list of drivers filtered by verification status and availability, *so that* I can process applications quickly.
- Filters: Pending, Verified, Rejected, and availability (Online, Offline, On trip). Search by name, email or phone.
- Each row shows licence details, vehicles, rating and ride count.

#### Feature F03.2 Verification decision
The administrator approves or rejects a driver, and the platform enforces the decision.

##### US-03.02 Verify or reject a driver · Must · Delivered
*As an* administrator, *I want* to approve or reject a driver with a note, *so that* only suitable drivers carry passengers.
- Status changes to **Verified** or **Rejected**, the time of the decision is recorded, and the optional note is saved.
- A driver cannot be rejected while **On trip**; I'm asked to try again after the ride.
- Rejecting a driver also takes them offline.

##### US-03.03 Unverified drivers can't work · Must · Delivered
*As the* platform, *I want* unverified drivers kept out of the ride flow, *so that* riders are protected.
- An unverified driver cannot go online or accept rides, and sees "Your account must be verified by an administrator…".

#### Feature F03.3 Verification status for drivers

##### US-03.04 See my verification status · Should · Delivered
*As a* driver, *I want* to see whether I'm pending, verified or rejected, and why, *so that* I know what to do next.
- The driver dashboard shows the current status and any administrator note.

---

### EPIC E04 Vehicle management

> Every ride is matched to a registered, roadworthy vehicle.

#### Feature F04.1 Vehicle registration

##### US-04.01 Add a vehicle · Must · Delivered
*As a* driver, *I want* to register my vehicle, *so that* riders know what will pick them up.
- Required: make, model, year, colour, plate number, category and seats.
- The year must be within the last 20 years (or next year). Seats: 2–8. Categories: **Mini**, **Sedan**, **SUV**.
- The plate number is unique across the platform.

##### US-04.05 Vehicle categories · Could · Delivered
*As a* customer, *I want* vehicles grouped into Mini, Sedan and SUV, *so that* I know what to expect.
- The category is captured for every vehicle and shown wherever the vehicle appears.
- Listed as a future enhancement in the synopsis; delivered early.

#### Feature F04.2 Active vehicle

##### US-04.02 Choose my active vehicle · Must · Delivered
*As a* driver with more than one vehicle, *I want* to mark one as active, *so that* riders see the right car.
- Exactly one vehicle per driver can be active.
- Vehicles cannot be switched during a trip.

#### Feature F04.3 Vehicle maintenance

##### US-04.03 Edit or remove a vehicle · Should · Delivered
*As a* driver, *I want* to correct or delete a vehicle, *so that* my list stays accurate.
- Edits follow the same rules as adding.
- The active vehicle cannot be removed while I am online; I'm asked to go offline first.

#### Feature F04.4 Admin vehicle register

##### US-04.04 Vehicle register for admins · Must · Delivered
*As an* administrator, *I want* to see, search, edit and remove every registered vehicle, *so that* I can keep the register clean.
- Filters by category and active state; search by plate, model or driver.
- Each row shows its owner (driver name).

---

### EPIC E05 Driver availability

> Ride requests reach only drivers who can actually take them.

#### Feature F05.1 Online / offline toggle

##### US-05.01 Go online or offline · Must · Delivered
*As a* driver, *I want* to switch between Online and Offline, *so that* I only get requests when I'm working.
- Going online requires a **Verified** account and an **active vehicle**; each missing requirement gives its own message.
- Availability cannot be changed in the middle of a trip.

#### Feature F05.2 Automatic trip status

##### US-05.02 On-trip status is automatic · Must · Delivered
*As the* platform, *I want* a driver's status to become **On trip** when they accept a ride and return to **Online** when the ride ends, *so that* busy drivers aren't offered new rides.
- Accepting sets On trip. Completing or cancelling the ride restores Online.

#### Feature F05.3 Driver dashboard

##### US-05.03 Driver dashboard · Should · Delivered
*As a* driver, *I want* a dashboard with today's rides and earnings, totals, cash still to collect, and my rating, *so that* I can track my work.
- Shows total rides, rides today, total earnings, earnings today, pending cash collection, average rating and rating count.
- It refreshes periodically without a page reload.

---

### EPIC E06 Ride booking (customer)

> A rider can book a taxi in under a minute, knowing the fare before confirming.

#### Feature F06.1 Location selection

##### US-06.01 Choose pickup and drop-off · Must · Delivered
*As a* customer, *I want* to set pickup and drop-off by searching an address, tapping the map or using my current location, *so that* the driver comes to the right place.
- Address search suggests places as I type (3+ characters).
- Tapping the map sets the active field and fills in the nearest address.
- **Use my current location** fills in the pickup from the device's GPS.
- A **Swap** button exchanges pickup and drop-off.
- Both points are shown on the map with a route line.

#### Feature F06.2 Fare preview

##### US-06.02 See the estimated fare before booking · Must · Delivered
*As a* customer, *I want* to see the distance, estimated time and fare before I confirm, *so that* there are no surprises.
- The estimate updates as soon as both points are set (rules in F08.1).
- Trips shorter than 0.2 km or longer than 300 km cannot be booked, and the reason is shown.

#### Feature F06.3 Ride request

##### US-06.03 Request a ride · Must · Delivered
*As a* customer, *I want* to request a ride with one tap, *so that* nearby drivers can accept it.
- A booking is created as **Requested** with a reference number in the form `SC-YYMMDD-XXXXX`.
- The fare is snapshotted onto the booking, so later fare changes don't affect it.
- I can have only **one ride in progress**; a second request shows "You already have a ride in progress…".

##### US-06.06 Unanswered requests expire · Should · Delivered
*As a* customer, *I want* a request nobody accepts to be closed automatically, *so that* I'm not left waiting forever.
- A request with no driver after **15 minutes** is cancelled automatically, and I can book again.

#### Feature F06.4 Ride tracking and details

##### US-06.04 Track my ride · Must · Delivered
*As a* customer, *I want* to see live status (finding a driver, driver on the way, driver arrived, on trip, completed), *so that* I know what's happening.
- Status refreshes automatically while the ride is active (polling in v1).
- Once accepted, I see the driver's name, phone, rating and vehicle.

##### US-06.07 View ride and payment details · Must · Delivered
*As a* customer, *I want* to open any ride and see its fare breakdown and payment status, *so that* I can keep my records.
- Ride details show the route, timeline timestamps, the fare snapshot (base fare, per-km rate, distance, estimate, final fare) and the payment status.

#### Feature F06.5 Ride cancellation

##### US-06.05 Cancel a ride · Must · Delivered
*As a* customer, *I want* to cancel before the trip starts, *so that* I'm not committed if my plans change.
- Cancelling is allowed while **Requested**, **Accepted** or **Arrived**, with an optional reason.
- A **Started** ride cannot be cancelled by the customer.
- The cancellation records who cancelled and when; an assigned driver becomes available again.

---

### EPIC E07 Ride dispatch and trip lifecycle (driver)

> The right driver gets each ride and moves it cleanly from request to completion.

#### Feature F07.1 Request queue

##### US-07.01 See incoming ride requests · Must · Delivered
*As an* online driver, *I want* a live list of open ride requests, *so that* I can pick one up.
- The list refreshes every 5 seconds and shows pickup, drop-off, distance and fare.
- Requests I declined don't reappear for me.

##### US-07.03 Decline a ride · Should · Delivered
*As a* driver, *I want* to decline a request I can't take, *so that* it disappears from my list.
- Only **Requested** rides can be declined. The ride stays open for other drivers.

#### Feature F07.2 Ride assignment

##### US-07.02 Accept a ride (first to accept wins) · Must · Delivered
*As a* driver, *I want* to accept a request, *so that* the ride is mine.
- To accept, I must be verified, online and have an active vehicle, and must not already have a ride in progress.
- If two drivers accept at the same moment, only the first succeeds (enforced in the database). The other sees "This ride was just accepted by another driver".
- An expired request cannot be accepted.

#### Feature F07.3 Trip progress

##### US-07.04 Update trip progress · Must · Delivered
*As a* driver, *I want* to mark **Arrived**, **Started** and **Completed**, *so that* the rider and the office see progress.
- Only valid next steps are allowed: Accepted → Arrived → Started → Completed. Invalid jumps are rejected.
- Each step records its timestamp.
- Completing the ride creates the payment record (F09.1) and updates my ride count.

##### US-07.05 View pickup and destination · Must · Delivered
*As a* driver, *I want* to see the rider's pickup and destination on a map with contact details, *so that* I can reach them.
- The active ride shows both points on the map and the rider's name and phone.

#### Feature F07.4 Driver ride history

##### US-07.06 Ride history · Should · Delivered
*As a* driver, *I want* a history of my rides, *so that* I can review my past work.
- Rides are listed with status, date, route and fare, and can be filtered by status and date range.

---

### EPIC E08 Fare management

> Fares are fair, predictable and controlled centrally.

#### Feature F08.1 Fare engine

##### US-08.01 Calculate the estimated fare · Must · Delivered
*As the* platform, *I want* to estimate distance and price from coordinates, *so that* every rider is quoted the same way.
- Distance uses the Haversine (straight-line) formula between pickup and drop-off.
- Fare = **max(base fare + distance × per-km rate, minimum fare)**, rounded to 2 decimals.
- Estimated duration assumes an average city speed of 28 km/h.
- The same formula is used by the API and the UI preview.

##### US-08.03 Fare snapshot on every booking · Must · Delivered
*As an* administrator, *I want* changes to fares to apply only to new bookings, *so that* past rides and receipts never change.
- Each booking stores its own distance, base fare, per-km rate and estimate.

#### Feature F08.2 Fare rule administration

##### US-08.02 Manage fare rules · Must · Delivered
*As an* administrator, *I want* to create, edit and delete fare rules (name, base fare, per-km rate, minimum fare), *so that* I can adjust pricing.
- Only one rule is **active** at a time; activating one deactivates the rest.
- The active rule cannot be deleted.
- Booking is blocked with "Ride pricing is not configured yet" if no rule is active.

##### US-08.04 Preview a fare rule · Could · Delivered
*As an* administrator, *I want* a live preview while editing a rule, *so that* I can see its effect before saving.
- The form shows sample fares for typical distances as values change.

---

### EPIC E09 Payments

> Every completed ride has a payment record that is easy to settle and audit.

#### Feature F09.1 Payment capture

##### US-09.01 Create a payment when a ride completes · Must · Delivered
*As the* platform, *I want* a cash payment record created automatically on completion, *so that* nothing is missed.
- Method: **Cash**. Status: **Pending**. Amount: the ride's final fare.

##### US-09.02 Mark cash as collected · Must · Delivered
*As a* driver, *I want* to confirm I've collected the cash, *so that* the ride is settled.
- Drivers can only mark **cash** payments as **Paid**.
- A payment that's already settled cannot be changed again.

#### Feature F09.2 Payment history

##### US-09.03 Payment history · Should · Delivered
*As a* customer or driver, *I want* my payment history, *so that* I can see what I paid or earned.
- Lists amount, method, status and ride reference, with filters and paging.
- For drivers, this is the **Earnings** page.

#### Feature F09.3 Payment administration

##### US-09.04 Payment oversight · Must · Delivered
*As an* administrator, *I want* to see all payments and update their status, *so that* I can reconcile and resolve disputes.
- Filters by status (Pending, Paid, Failed, Refunded) and method.
- Status changes are recorded with a timestamp.

---

### EPIC E10 Ratings and feedback

> Riders' experience drives driver quality.

#### Feature F10.1 Rider review

##### US-10.01 Rate my driver · Must · Delivered
*As a* customer, *I want* to rate my driver from 1 to 5 stars with optional written feedback, *so that* good service is recognised.
- Only **completed** rides can be rated, and each ride only **once**.
- Feedback is optional, up to 1,000 characters.

#### Feature F10.2 Driver rating score

##### US-10.02 Average rating · Must · Delivered
*As the* platform, *I want* each driver's average rating recalculated after every review, *so that* it's always current.
- The average (2 decimals) and the rating count update in the same transaction as the review.

##### US-10.03 See my ratings · Should · Delivered
*As a* driver, *I want* to see my reviews and a rating summary, *so that* I can improve.
- Shows the average, the total count, a breakdown by star rating, and individual comments.

#### Feature F10.3 Review oversight

##### US-10.04 Review oversight · Should · Delivered
*As an* administrator, *I want* to browse all ratings and feedback, *so that* I can act on poor service.
- Filters by star rating and by driver.

---

### EPIC E11 Admin dashboard and operations

> Operations staff can see the business at a glance and act on any account or booking.

#### Feature F11.1 Operations dashboard

##### US-11.01 Operations dashboard · Must · Delivered
*As an* administrator, *I want* a dashboard of key numbers and trends, *so that* I know how the platform is doing.
- **Totals:** customers; drivers (verified, pending, online); vehicles; bookings (active, completed, cancelled); revenue; pending payments; average rating.
- **Breakdowns:** bookings by status, a daily trend of bookings, completions and revenue (default: last 7 days), top drivers, and the rating distribution.
- The most recent bookings are listed.
- The dashboard refreshes every minute.

#### Feature F11.2 Customer account control

##### US-11.02 Manage customer accounts · Must · Delivered
*As an* administrator, *I want* to search customers and block or unblock them, *so that* I can deal with abuse.
- Blocking takes effect on the user's next request.
- I cannot change the status of my own account.

#### Feature F11.3 Booking oversight

##### US-11.03 Manage all bookings · Must · Delivered
*As an* administrator, *I want* to see and filter every booking, *so that* I can monitor rides and support customers.
- Filters by status and date range; search by reference, customer or driver.
- Each booking opens its full details.

##### US-11.04 Cancel any ride, including a started one · Should · Delivered
*As an* administrator, *I want* to cancel any ride with a reason, *so that* I can handle incidents.
- Admins can also cancel a **Started** ride.
- The cancellation records the reason, the role that cancelled it, and the time.

#### Feature F11.4 Supply management

##### US-11.05 Manage drivers and vehicles · Must · Delivered
*As an* administrator, *I want* driver and vehicle management in the admin panel, *so that* the platform's supply stays healthy.
- Covered by US-03.01, US-03.02 and US-04.04.

---

### EPIC E12 Own fleet: cars and drivers

> The company manages its **own** cars and employed drivers separately from the partner marketplace.

#### Feature F12.1 Fleet car register

##### US-12.01 Register an own-fleet car · Must · Delivered
*As a* fleet manager, *I want* to add the cars the company owns, *so that* I can rent them out.
- Same vehicle fields and rules as F04.1 (make, model, year, colour, unique plate, category, seats).
- I can set a **default driver** for the car.
- Fleet cars don't appear in the marketplace vehicle list or the customer booking flow.

#### Feature F12.2 Fleet driver register

##### US-12.02 Register an own-fleet driver · Must · Delivered
*As a* fleet manager, *I want* to add our drivers with name, phone, licence number, licence expiry and notes, *so that* I can assign them to bookings.
- Phone and licence number are unique among fleet drivers.
- Fleet drivers have **no login**; they use trip links (F14.2).
- The list shows each driver's licence status (valid or expired) and how many cars they drive by default.

#### Feature F12.3 Fleet record lifecycle

##### US-12.03 Deactivate instead of delete · Must · Delivered
*As a* fleet manager, *I want* to mark a car or driver inactive, *so that* history is kept while they're out of service.
- Inactive cars and drivers can't be chosen for new bookings.
- A car or driver with **upcoming confirmed or ongoing bookings** can't be deactivated until those are moved or cancelled.

##### US-12.04 Delete safely · Should · Delivered
*As a* fleet manager, *I want* to delete a car or driver added by mistake, *so that* lists stay clean.
- Only cars and drivers with **no booking history** can be deleted; otherwise I'm told to deactivate them instead.

#### Feature F12.4 Fleet search and filters

##### US-12.05 Search and filter the fleet · Could · Delivered
*As a* fleet manager, *I want* to search and filter cars and drivers, *so that* I can find one quickly.
- Cars can be searched by plate, make or model and filtered by category. Drivers can be searched by name, phone or licence and filtered by active state.

---

### EPIC E13 Own fleet: rental bookings

> The fleet manager can book an own car with its driver for a phone or walk-in customer in under a minute, with no chance of double-booking.

#### Feature F13.1 Walk-in booking

##### US-13.01 Book a fleet car for a walk-in customer · Must · Delivered
*As a* fleet manager, *I want* to create a rental with the customer's name and phone, the car, the driver, From and To locations and a price, *so that* the customer has a confirmed car.
- The customer needs no account; name (2–100 characters) and phone are entered by hand.
- The driver defaults to the car's default driver and can be changed.
- I enter the price myself (greater than 0).
- The booking gets a reference number in the form `FL-YYMMDD-XXXXX` and starts as **Confirmed**.

#### Feature F13.2 Booking window

##### US-13.02 Today or tomorrow only · Must · Delivered
*As a* fleet manager, *I want* bookings limited to **today or tomorrow**, *so that* the schedule stays short-term and manageable.
- The form offers only Today and Tomorrow.
- The API rejects any other date with "Bookings can only be made for today or tomorrow".
- "Today" is determined in the fleet time zone (India Standard Time).

#### Feature F13.3 Full day / time slot

##### US-13.03 Full day or time slot · Must · Delivered
*As a* fleet manager, *I want* to book a car for the whole day or for a start and end time, *so that* I can fit short trips around each other.
- A **Full day** booking holds the car and driver for the entire date.
- A **Time slot** needs both times, the end after the start on the same day. For today, the start must still be in the future.

#### Feature F13.4 Double-booking protection

##### US-13.04 No double booking · Must · Delivered
*As a* fleet manager, *I want* the system to stop overlapping bookings, *so that* a car or driver is never promised twice.
- A full-day booking clashes with any other booking that day. Two time slots clash only if they overlap; back-to-back slots, such as 12:00–15:00 then 15:00–16:00, are allowed.
- The check is made for the **car** and for the **driver** separately, so one driver can't be on two cars at once.
- The form shows each car as **Free** or **Booked (time)**.
- The server re-checks while holding a lock, so two staff booking at the same moment cannot both succeed. A clash returns the conflicting booking's reference.
- Cancelled and completed bookings don't block anything.

#### Feature F13.5 Day schedule

##### US-13.05 Day schedule · Should · Delivered
*As a* fleet manager, *I want* a Today / Tomorrow timeline with one row per car, *so that* I can see free time at a glance and book from it.
- Each row shows the car, its default driver and colour-coded booking blocks on a 24-hour bar. On mobile, these appear as chips.
- A **Book** button on each row opens the form with that car selected; it's disabled when the car is booked for the full day.
- Clicking a confirmed booking opens it for editing.

#### Feature F13.6 Booking changes and lifecycle

##### US-13.06 Edit a confirmed booking · Must · Delivered
*As a* fleet manager, *I want* to change customer details, route, price, time, car or driver, *so that* I can handle changes.
- Only **Confirmed** bookings can be edited.
- Changing the date, time, car, driver or trip type re-runs the date rules and conflict checks, ignoring the booking itself. Changing only text or the price does not.

##### US-13.07 Run and close bookings · Must · Delivered
*As a* fleet manager, *I want* to start, complete or cancel a booking, *so that* the schedule reflects reality.
- Allowed status flow: Confirmed → On trip → Completed, and Confirmed or On trip → Cancelled.
- A booking for a later date can't be started yet.
- Cancelling takes an optional reason and frees the car and driver.
- The bookings list can be filtered by status and searched by reference, customer, phone, address or plate. An **All dates** view shows history.

---

### EPIC E14 Trip types and driver trip link

> Every fleet booking is clearly one-way or a round trip, and fleet drivers report progress from their phone without an account.

#### Feature F14.1 Trip type

##### US-14.01 One-way or round trip · Must · Delivered
*As a* fleet manager, *I want* to mark a booking as **One way** or **Round trip**, *so that* the driver and office know whether the car comes back with the customer.
- One way is the default.
- The trip type is shown in the bookings list, on the schedule and on the driver's page.

##### US-14.02 Round-trip return time · Must · Delivered
*As a* fleet manager, *I want* to enter when the customer leaves the destination to come back, *so that* the driver knows when to wait and return.
- A round trip requires a return time.
- For a time slot, the return time must be between the start and end times. For today, it must be in the future.
- The schedule shows a marker at the return time.

#### Feature F14.2 Driver trip link

##### US-14.03 Private trip link for the driver · Must · Delivered
*As a* fleet driver, *I want* a link that opens my trip on my phone without signing in, *so that* I can see what to do and report progress.
- Every booking has a unique, hard-to-guess link (`/trip/<token>`).
- The page shows the car, customer name with a **Call** button, pickup and drop with **Map** links, date and time, trip type and return time.
- It **never** shows the price, internal notes or other admin data.

##### US-14.06 Keep links safe · Must · Delivered
*As a* fleet manager, *I want* trip links to stop working when they're no longer needed, *so that* old links can't be misused.
- A link expires at the end of the day after the booking date and shows "This trip link has expired".
- A cancelled booking's link shows "This booking was cancelled".
- An unknown link shows "This trip link is not valid".
- Requests through trip links are rate-limited to 30 per minute.
- The API can issue a new link, which immediately disables the old one. The admin UI button is in the backlog (US-18.12).

#### Feature F14.3 Link sharing

##### US-14.04 Send the link to the driver · Must · Delivered
*As a* fleet manager, *I want* to copy the trip link or send it on WhatsApp, *so that* the driver gets it instantly.
- **Copy link** puts the full URL on the clipboard.
- **Send on WhatsApp** opens WhatsApp with the driver's number and a ready-made message (trip details plus link). No paid messaging service is used.

#### Feature F14.4 Driver trip actions

##### US-14.05 Report trip progress with one tap · Must · Delivered
*As a* fleet driver, *I want* one big button for my next step, *so that* updating the office is effortless.
- One way: **Start trip → Customer dropped → Reached base**.
- Round trip: **Start trip → Reached destination → Trip complete**.
- Steps that end the ride (Customer dropped, Trip complete) ask for a second tap to confirm.
- A future-dated trip shows "The Start button will appear on that day".
- Out-of-order or repeated steps are rejected.

---

### EPIC E15 Returning-empty alerts and return-leg sales

> When a car drops a one-way customer, the office knows immediately and can fill the empty drive back with a paying customer.

#### Feature F15.1 Empty-return detection

##### US-15.01 Detect an empty return · Must · Delivered
*As the* platform, *I want* a completed **one-way** trip to mark the car as **Returning empty**, *so that* the office can act.
- Triggered when the driver taps **Customer dropped**, or when the fleet manager marks a one-way booking **Completed**. Both use the same rule.
- Round trips never trigger it.

#### Feature F15.2 Admin alerts

##### US-15.02 Alert the office · Must · Delivered
*As a* fleet manager, *I want* an in-app alert when a car starts returning empty, *so that* I can find it a return customer quickly.
- A bell in the admin header shows the unread count.
- A popup appears within about **20 seconds** without refreshing, for example "Returning empty: DL3CFL0002 (Suresh Yadav)", with a **View** action.
- The alert message names the driver, customer, drop location and drop time.
- Alerts can be opened, marked read one by one, or all marked read.

#### Feature F15.3 Returning-empty board

##### US-15.03 Returning-empty list · Must · Delivered
*As a* fleet manager, *I want* a list of every car currently returning empty, *so that* nothing slips through.
- A highlighted **Returning empty** card at the top of Fleet bookings lists each car with its driver, where it's empty and how long ago it dropped.
- It has two actions: **Book return customer** and **Back at base**.

##### US-15.05 Close the loop at base · Must · Delivered
*As a* fleet driver or fleet manager, *I want* to mark the car **Back at base**, *so that* it leaves the returning-empty list.
- Available from the driver's link (**Reached base**) and from the admin card.
- The alert is marked read. Repeating the action is rejected.

#### Feature F15.4 Return-leg booking

##### US-15.04 Sell the return leg · Must · Delivered
*As a* fleet manager, *I want* the booking form pre-filled for the trip back, *so that* I can confirm a return customer in seconds.
- The form is pre-filled with the same car and driver, **From** = the drop location, **To** = the original pickup, today, and a time slot starting at the next half hour.
- Saving links the two bookings. The original shows **Return booked** with the new reference, and its alert is marked read.
- A second return booking for the same trip is rejected.
- If the return booking is cancelled, the original goes back to **Returning empty**.

---

### EPIC E16 Maps and location

> Locations are quick to enter and accurate for India, with no hard-coded home city.

#### Feature F16.1 Location-aware maps

##### US-16.01 Start from where I am · Must · Delivered
*As a* customer or fleet manager, *I want* maps and suggestions to start from my location, *so that* nearby places come first.
- The browser asks for location once per page load.
- If allowed: the booking map opens at the user's location, and address suggestions favour nearby places.
- If denied or unavailable: the map shows **all of India** and no city is preferred. There is **no default city**.
- Location is used only to centre and rank; it never fills a field without the user asking.

#### Feature F16.2 Address search

##### US-16.02 India-only address search · Must · Delivered
*As a* user, *I want* suggestions limited to India, *so that* I don't pick a foreign place by mistake.
- Search is restricted to the countries in `NEXT_PUBLIC_GEOCODER_COUNTRIES` (default `in`; empty means worldwide).
- Outstation destinations such as Agra, Jaipur and Mumbai remain searchable.

##### US-16.04 Drop suggestions near the pickup · Could · Delivered
*As a* fleet manager, *I want* drop-off suggestions to favour the area around the chosen pickup, *so that* local trips are faster to enter.
- Once the pickup has coordinates, To suggestions are ranked around it. Otherwise they are ranked around the user's location.

#### Feature F16.3 Free-text addresses

##### US-16.03 Typed addresses are accepted · Should · Delivered
*As a* fleet manager, *I want* to type an address that isn't in the suggestions, *so that* local landmarks and gate numbers still work.
- Free text is saved as the address when no suggestion is picked; coordinates are then left empty.

---

### EPIC E17 Platform quality (non-functional)

> The platform is secure, reliable and easy to maintain.

#### Feature F17.1 Security

##### US-17.01 Secure by default · Must · Delivered
*As the* business, *I want* industry-standard protections, *so that* user data and accounts are safe.
- Passwords are hashed with bcrypt and never returned by any API.
- JWTs are signed and checked for the issuer.
- Requests pass through security headers (helmet) and a CORS allow-list.
- General API traffic is limited to 300 requests per minute per IP, with stricter limits on sign-in and trip links.

#### Feature F17.2 Data integrity

##### US-17.02 Consistent data · Must · Delivered
*As the* business, *I want* multi-step changes to succeed or fail as a whole, *so that* records never contradict each other.
- Booking creation, ride acceptance, cancellation, review creation, trip completion with its alert, and return-leg linking all run in database transactions.
- Uniqueness is enforced by database constraints.

#### Feature F17.3 Validation and errors

##### US-17.03 Validated input, clear errors · Must · Delivered
*As a* user or integrator, *I want* invalid requests rejected with field-level messages, *so that* I know what to fix.
- Every request body, query and path is validated (zod).
- Errors use one format (`success`, `message`, `code`, optional field `errors`) with correct HTTP status codes (400, 401, 403, 404, 409, 410, 422, 429).

#### Feature F17.4 Developer experience

##### US-17.04 Documented API · Should · Delivered
*As a* developer, *I want* interactive API documentation, *so that* I can integrate and test quickly.
- Swagger UI is at `/api/docs` and the raw spec at `/api/docs.json`; every endpoint is described.

##### US-17.05 Maintainable codebase · Should · Delivered
*As a* developer, *I want* shared types and clear layering, *so that* changes are safe and quick.
- One shared package defines the models, DTOs and enums used by both the API and the web app; a DTO change breaks the build until the matching validation schema is updated.
- The API is layered as route → controller → service → repository, with dependency injection.

#### Feature F17.5 Configuration

##### US-17.06 Configurable locale · Could · Delivered
*As an* operator, *I want* currency, locale and map search settings in configuration, *so that* the product can serve other regions.
- `NEXT_PUBLIC_CURRENCY`, `NEXT_PUBLIC_LOCALE`, `NEXT_PUBLIC_GEOCODER_URL` and `NEXT_PUBLIC_GEOCODER_COUNTRIES` change the behaviour without code changes.

---

### EPIC E18 Future enhancements

> What's next. These stories are not built yet; their acceptance criteria are drafts to refine before development.

#### Feature F18.1 Smart location

##### US-18.01 GPS-checked drop · Should · Backlog
*As a* fleet manager, *I want* the driver's GPS position checked when they tap "Customer dropped", *so that* a drop reported far from the destination is flagged.
- Uses the phone browser's location and the existing distance formula; no paid service is needed.
- Within about 500 m of the drop point: completes normally. Further away, or GPS unavailable: the drop is allowed but the alert is flagged.

##### US-18.02 Google Maps address search · Could · Backlog
*As a* customer, *I want* Google Maps address search, *so that* Indian addresses and landmarks are found more reliably.
- Needs a Google Maps Platform key with billing enabled; usage-based cost.

##### US-18.03 Live driver tracking · Should · Backlog
*As a* customer, *I want* to see my driver's live position on the map, *so that* I know exactly when they'll arrive.

#### Feature F18.2 Smart dispatch and real time

##### US-18.04 Nearest-driver dispatch · Should · Backlog
*As the* platform, *I want* rides offered to the nearest available drivers first, *so that* pickups are faster.

##### US-18.05 Real-time updates · Should · Backlog
*As any* user, *I want* instant updates without waiting for a refresh, *so that* the app feels live.
- Replace polling with Socket.IO.

#### Feature F18.3 Payments and pricing

##### US-18.06 Online payments · Must (next) · Backlog
*As a* customer, *I want* to pay online (UPI or card), *so that* I don't need cash.
- Payment gateway integration; the payment model already supports the **Online** method.

##### US-18.08 Promo codes · Could · Backlog
*As a* customer, *I want* to apply a promo code, *so that* I get a discount.

#### Feature F18.4 Advance booking

##### US-18.07 Schedule a ride · Should · Backlog
*As a* customer, *I want* to schedule a ride in advance, *so that* I can plan trips.
- Marketplace rides are on-demand only today. Fleet bookings already allow today and tomorrow.

#### Feature F18.5 Mobile and notifications

##### US-18.09 Mobile apps · Could · Backlog
*As a* customer or driver, *I want* a mobile app, *so that* I get push notifications and background location.
- Also unlocks automatic drop detection for fleet drivers.

##### US-18.10 Off-app alerts · Could · Backlog
*As a* fleet manager, *I want* returning-empty alerts by SMS, email or WhatsApp, *so that* I'm told even when the admin panel is closed.
- Needs a messaging provider.

#### Feature F18.6 Fleet insights and tools

##### US-18.11 Fleet earnings report · Could · Backlog
*As a* fleet manager, *I want* a fleet earnings report by car and driver, *so that* I can see which cars earn most.
- The data is already stored on fleet bookings.

##### US-18.12 Regenerate trip link from the UI · Could · Backlog
*As a* fleet manager, *I want* a **Regenerate link** button on a booking, *so that* I can replace a leaked trip link from the UI.
- The API endpoint already exists (`POST /fleet/bookings/:id/regenerate-link`).
