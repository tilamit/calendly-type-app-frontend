# Angular Calendar Sync System

A lightweight Angular application for booking and calendar synchronization with optimistic UI updates and timezone-aware handling (Europe/London / BST).

## Overview

This project provides a calendar and booking system that integrates with a .NET backend for availability and bookings. Key features include:

- Month, week and day calendar views
- Booking creation, update and deletion with optimistic UI updates
- Availability lookup with server-side time-slot support
- Timezone-aware date/time handling (Europe/London; BST/GMT) to avoid off-by-one day issues
- Google calendar sync scaffolding
- Authentication guard

## Features Implemented

- Interactive calendar container and multiple views (month, week, day)
- Booking form with optimistic create/update flows (`CalendarEnhancedService`)
- Availability service returning `TimeSlot` objects
- Date/time helpers to produce timezone-aware ISO strings
- Optimistic state tracking for create/update operations
- Routing with guarded layout
- Basic layout and user logout handling

## Prerequisites

- Node.js (v18+ recommended)
- npm (v9+ recommended)
- Angular CLI (optional, for development): `npm i -g @angular/cli`
- .NET backend running (see API section)

## Dependencies

Key front-end dependencies:

- Angular 16+ (standalone components used)
- rxjs
- jest + jest-preset-angular (Unit testing)

Optional (Recommended for timezone handling improvements):

- `luxon` or `date-fns-tz` (Not currently required, but recommended for robust timezone conversions)

## Backend / API

This front-end expects a .NET backend available at `https://localhost:7045` (Default for local development). Required endpoints include:

- `GET /api/Availability/slots?date=YYYY-MM-DD&userId=...` - returns available `TimeSlot`s for a date
- `GET /api/Bookings/range?startDate=...&endDate=...&userId=...` - bookings in a range
- `POST /api/Bookings` - create booking
- `PUT /api/Bookings/{id}` - update booking
- `DELETE /api/Bookings/{id}` - delete booking
 
Adjust `src/environments/environment.ts` if your backend runs on a different URL or port.

## Running Locally

1. Clone the repository

2. Install dependencies

3. Start the backend (.NET) and ensure it runs on `https://localhost:7045` or update `src/environments/environment.ts` accordingly.

4. Run the Angular dev server

5. Open `http://localhost:4200` in your browser.

## Testing

Unit tests use Jest. Run:

````````
npm run test
````````

Ensure `setup-jest.ts` exists and `jest.config.js` is configured.

## Environment Configuration

Edit `src/environments/environment.ts` and `src/environments/environment.prod.ts` for API base URLs, feature toggles or other environment-specific settings.

## Timezone Notes

- The app includes helpers that format date-only and date-time payloads in the `Europe/London` IANA timezone to correctly handle BST/GMT and avoid day-shift issues.
- If you need to support additional timezones or more robust conversions, consider adding `luxon` or `date-fns-tz` and replacing the current helpers.

## Folder Structure

- `src/app/core` - Services, models, guards, interceptors
- `src/app/shared/calendar` - Calendar components and booking form
- `src/app/features` - Feature pages (Dashboard, bookings, availability, auth)
- `src/environments` - Environment configuration

## Developer Notes

- Optimistic updates are implemented via `CalendarEnhancedService` with a `BehaviorSubject` to track pending operations.
- Date-only API calls use timezone-aware helpers to avoid off-by-one errors when converting instants across timezones.
- The app uses standalone components and route-level lazy loading for faster builds.

## Troubleshooting

- If dates appear shifted by a day, ensure the browser/system timezone and the backend timezone align or rely on the timezone helpers provided.
- If API calls fail, check the browser console and network tab and verify the backend is reachable and CORS is configured.

## Future Improvements

- Replace custom timezone logic with `luxon`/`date-fns-tz`
- Add end-to-end tests (Cypress)
- Provide more detailed error handling and toasts for user feedback
- Add unit tests for timezone edge cases and DST transitions

