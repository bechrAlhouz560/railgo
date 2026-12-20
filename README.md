# RailGo

Train traffic and ticketing app built entirely with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS 4.

## Run

    npm install
    cp .env.example .env.local
    npm run dev

Open http://localhost:3000. Production: `npm run build && npm start`.

## Features

- Search direct trains by route and date, with fares, seat counts and live status
- Seat map with segment-aware availability, passenger fares (adult, child, senior)
- Booking API with server-side validation and double-booking protection
- Ticket page with QR code, print view, self-service cancellation (up to 2 hours before departure, 90% refund)
- Booking lookup by reference and email
- Live traffic board: line diagram with moving trains, station departures, delays, cancellations, auto refresh every 10 seconds
- Train detail page with stop-by-stop times
- Operations dashboard at /admin: set delays, notes and cancellations per train and date, KPIs, recent bookings

## Structure

    app/            routes, pages, API handlers, server actions
    components/     SearchForm, BookingForm, LiveBoard, LineDiagram, ...
    lib/network.ts  stations, lines, generated timetable
    lib/traffic.ts  live train state computed from schedule, clock and disruptions
    lib/booking.ts  seat availability, ticket creation and cancellation
    lib/db.ts       storage (JSON file in .data/)

## API

    GET    /api/traffic          live snapshot of all trains
    GET    /api/stations
    POST   /api/tickets          { trainId, from, to, date, cls, email, passengers[] }
    DELETE /api/tickets/:ref     { email }

## Notes

- Train positions are computed from the timetable and the current time (Africa/Casablanca), so no background worker is needed.
- `lib/db.ts` stores data in `.data/db.json`, which suits one server process. For production, replace it with Prisma and PostgreSQL; the rest of the code only calls its exported functions.
- Payment is a demo step. Integrate Stripe or CMI in `components/BookingForm.tsx` and `app/api/tickets/route.ts`.
- Set `ADMIN_PASSWORD` before deploying.
