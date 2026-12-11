# Eventify: Event Management & Registration Platform

Multi-organization web app where organizations sign up, create events, build a public landing page
and a dynamic registration form, set free ticket categories with seat limits, publish a public link,
and manage participants (search, filter, CSV export).

Built for the Addon Shareware hiring assignment.

- Live app: [add link, optional]
- API: [add link, optional]
- Demo video: [add link]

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

## Features skipped / not done

[Edit honestly. For example:] Admin panel, QR-code ticket, drag-and-drop reordering, extra templates (one template only), file-upload field type, custom min/max rules, automated tests (tested manually with the REST Client extension and in the browser).

## Known issues

- Confirmation email works only when SMTP values are set in `.env`; otherwise registration succeeds and the skipped email is logged.
- Image upload needs Cloudinary keys; without them an image URL can be pasted instead.
- If the frontend and backend are deployed on different domains, some browsers block third-party cookies, which can break login.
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

