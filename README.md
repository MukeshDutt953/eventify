# Eventify: Event Management & Registration Platform

Multi-organization web app where organizations sign up, create events, build a public landing page
and a dynamic registration form, set free ticket categories with seat limits, publish a public link,
and manage participants (search, filter, CSV export).

## Tech stack and why

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + Vite, Tailwind CSS, React Router, Axios, Context API | Fast to build, component reuse, no extra state library needed |
| Backend | Node.js + Express (REST) | Simple, widely known, easy to explain |
| Database | MongoDB Atlas + Mongoose | Landing page sections and dynamic form answers have flexible shapes; documents store them naturally. Atomic `$inc` updates protect seat counts |
| Auth | JWT in an HTTP-only cookie, bcrypt | Token not readable by JavaScript, passwords hashed |
| Files | Cloudinary | Persistent image storage |
| Email | Nodemailer (any SMTP, Mailtrap for testing) | Provider independent |

## Features completed

- Organization signup (name, email, phone, password), login, logout; private dashboard
- Dashboard: total/active/draft/published/upcoming events, total registrations, recent registrations, create-event shortcut
- Event creation and editing, banner and logo upload, unique readable slug (`/event/tech-fest-2027`)
- Landing page builder: 9 section types, add/remove/hide/reorder with up/down buttons, headings and content, image uploads, colours and font, preview, saved per event
- Dynamic registration form builder: 9 field types, custom options, required/optional, placeholders, reorder; Full Name and Email always required
- Ticket categories with capacity, active/inactive, event capacity limit, registration start/end dates, remaining seats on the public page
- Publish / unpublish / close and reopen registration / cancel / delete; publish blocked until landing page, form and a ticket exist
- Public page: no login needed; server validates every answer against the saved form
- Participant registration: unique registration ID, confirmation page, confirmation email, no overbooking under simultaneous requests
- Participant management: table, details view, search (name/email/phone), filters (ticket, date), pagination, CSV export
- Per-event stats and registrations-over-time list
- Organization profile (logo, description)

 ## How it works

This is the path a user takes, which is also the order I built things in.

1. Sign up. An organization creates an account with its name, a valid email, phone number and password. After signing up it is sent to the login page (it does not log in automatically).

2. Log in. After login you land on the dashboard. Every number there (total events, active, draft, published, upcoming, total registrations, recent registrations) is calculated from the database for your organization only. The sidebar has: Dashboard, My Events, Create Event, Event Management, Organization Profile and Logout.

3. Create an event. Click Create Event. You fill in the basic details (name, description, category, date, start and end time, online or offline, venue, organizer and contact details, registration start and end dates, total capacity, banner and logo). The moment you save, the event exists in the database as a draft with its own readable URL, and you move into a five-step flow. You can jump between the steps at any time from the bar at the top:

Event details: what you just filled in. You can come back and edit it later.
Landing page: a no-code builder for the public page. You pick from sections like Hero, About, Event Details, Speakers, Schedule, Sponsors, Venue, FAQs and Contact. You can add, hide, delete and reorder them with up/down buttons, change headings and text, upload images, and choose colours and a font. There is a Preview button, and everything is saved per event.
Registration form: you decide what you want to ask participants. Name and email are always there. You can add things like college, course, year of study or company, choose the type (short text, long text, email, phone, number, dropdown, radio, checkbox, date), add options for choice fields, and mark each field required or optional.
Tickets: add ticket categories such as General Pass, Student Pass or VIP. Each has its own number of seats and an active/inactive switch. A category cannot have more seats than the whole event.
Manage & publish: a checklist shows what is still missing. When the landing page, form and at least one ticket are saved, the Publish button unlocks and you get the public link, for example /event/tech-fest-2027. From here you can also unpublish, close or reopen registration, cancel or delete the event, open the participant list and export a CSV. You also see live stats: registrations per ticket, seats left, and registrations over time.

4. A visitor registers. Anyone can open the public link without logging in. They see the landing page the organizer designed, the remaining seats for each ticket, and the form the organizer built. After submitting they get a confirmation page with a unique registration ID, and an email if mail is configured.

5. The organizer sees the result. Under Participants there is a table with search (name, email, phone), filters (ticket category, registration date), pagination, a details view for each person with all their answers, and CSV export. The dashboard's "recent registrations" updates too.

My Events lists all events of the logged-in organization with search and filters, and Event Management is a shortcut page to manage or view participants of any event. Organization Profile is where you set the logo and description.
 
## What I would check if I were reviewing this

If you only have ten minutes, this path covers most of the project:

Sign up, log in, and look at the empty dashboard.
Create an event and go through all five steps. Refresh the browser on the landing page and form builders, and your changes should still be there.
Try to publish before saving the form or tickets. It should refuse and tell you what is missing.
Publish, then open the public link in a private window (no login).
Register once. Then register again with the same email (it is rejected). Then submit with a wrong email or leave a required field empty.
Make a ticket with only 1 seat, register once, and check that the second person sees "sold out".
Back in the dashboard, search and filter the participants and download the CSV.
Close registration and reload the public page. Unpublish and reload again.
Create a second organization and try to open the first one's event link or ID. It should behave as if the event does not exist.

## Files worth reading for the code review:

backend/middleware/ownership.js and backend/middleware/auth.js: how one organization is kept away from another's data
backend/controllers/publicController.js: public registration and the seat reservation
backend/utils/validateAnswers.js: server-side check of every submitted answer against the saved form
frontend/src/components/LandingRenderer.jsx: the one component that draws every landing page from saved data (builder preview and public page use the same one)
frontend/src/pages/LandingPageBuilder.jsx and RegistrationFormBuilder.jsx
Things I paid attention to
Organizations cannot see each other's data. The organization always comes from the login cookie, never from anything the browser sends. Every event query includes the logged-in organization's ID, so someone else's event just returns "not found".
Seats cannot be overbooked. When two people click Register at nearly the same moment, the seat is taken with a single conditional update in MongoDB (only if seats are still free). If anything fails afterwards, the seat is given back.
The server does not trust the browser. The form is validated in the browser for convenience, and again on the server against the saved form configuration.
No hardcoded pages. The landing page and registration form of every event come from the database. Two events can look and ask completely different things.
Smaller things: Helmet, CORS limited to my frontend, rate limiting on login and registration, input sanitising against NoSQL injection, and CSV cells that start with =, +, - or @ are escaped so spreadsheets do not run them as formulas.

## Known issues

- Confirmation email works only when SMTP values are set in `.env`; otherwise registration succeeds and the skipped email is logged.
- Image upload needs Cloudinary keys; without them an image URL can be pasted instead.
- Changing the event name does not change its public URL.

## Assumptions

- Events are single-day; end time must be after start time.
- Registration end date is inclusive (registration stays open until the end of that day, UTC).
- Duplicate policy: one registration per email address per event.
- Ticket category capacity cannot exceed event capacity; the event capacity is also enforced as a total.
- Ticket categories with registrations cannot be deleted, only deactivated.
- Logo and description are set on the Organization Profile page, not on the signup form.
- Every account is an organization; there is no admin role.

## Setup

Requirements: Node 18+, a free MongoDB Atlas cluster.

```bash
git clone [your repo url]
cd eventify

# Backend
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run dev               # http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

### backend/.env.example

```
PORT=5000
NODE_ENV=development
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
```

### frontend/.env.example

```
VITE_API_URL=http://localhost:5000/api
```

## Test credentials

Organization: `abc@college.com` / `Password@123`
(Create it with the signup page if it does not exist on your database.)

## Database design

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : creates
  ORGANIZATION ||--o{ REGISTRATION : owns
  EVENT ||--o| REGISTRATION_FORM : has
  EVENT ||--o{ TICKET_CATEGORY : has
  EVENT ||--o{ REGISTRATION : receives
  TICKET_CATEGORY ||--o{ REGISTRATION : "chosen in"
```

| Collection | Key fields |
|---|---|
| Organization | name, email (unique), phone, password (hashed, hidden), logo, description, isActive |
| Event | organization, name, slug (unique), details, registrationStart/End, maxCapacity, registrationCount, status, registrationClosed, landingPage {theme, sections[]} |
| RegistrationForm | event (unique), organization, fields[] {fieldId, label, type, required, placeholder, options, order} |
| TicketCategory | event, organization, name, capacity, registeredCount, isActive; unique (event, name) |
| Registration | registrationId (unique), event, organization, ticketCategory, name, email, phone, answers (object), status; unique (event, email) |

The landing page lives inside the Event document because it is always loaded together with it.

## Security

- Passwords hashed with bcrypt (12 rounds); JWT in HTTP-only cookie; Helmet; CORS limited to `CLIENT_URL`; rate limiting; `express-validator`; NoSQL-injection sanitising.
- Multi-tenancy is enforced on the server: the organization comes from the login cookie, never from the request body, and every event query includes `organization = logged-in organization`. Another organization's event returns 404.
- Registration answers are validated on the server against the saved form, not the browser's rules.
- Seats are reserved with atomic conditional updates so simultaneous registrations cannot overbook.
- CSV export neutralises spreadsheet formulas.

## API summary

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /login`, `POST /logout`, `GET /me` |
| Organization | `GET/PUT /api/organizations/profile` |
| Dashboard | `GET /api/dashboard/stats`, `GET /recent-registrations` |
| Events | `POST/GET /api/events`, `GET/PUT/DELETE /api/events/:id`, `PATCH /:id/publish`, `/unpublish`, `/close-registration`, `/reopen-registration`, `/cancel` |
| Landing page | `GET/PUT /api/events/:id/landing-page` |
| Form | `GET/PUT /api/events/:id/registration-form` |
| Tickets | `GET/POST /api/events/:id/tickets`, `PUT/DELETE /:ticketId` |
| Participants | `GET /api/events/:id/registrations`, `/registrations/:registrationId`, `/registrations/export`, `GET /api/events/:id/stats` |
| Uploads | `POST /api/uploads/image` |
| Public | `GET /api/public/events/:slug`, `POST /api/public/events/:slug/register` |
