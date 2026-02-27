import { Routes } from "@angular/router";
import { authGuard } from "./core/guards/auth.guard";
import { publicGuard } from "./core/guards/public.guard";

export const routes: Routes = [
  {
    path: "auth/login",
    loadComponent: () => import("./features/auth/login.component").then(m => m.LoginComponent),
    canActivate: [publicGuard]
  },
  {
    path: "auth/callback",
    loadComponent: () => import("./features/auth/auth-callback.component").then(m => m.AuthCallbackComponent)
  },
  {
    path: "",
    loadComponent: () => import("./layout/layout.component").then(m => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: "dashboard", loadComponent: () => import("./features/dashboard/dashboard.component").then(m => m.DashboardComponent) },
      { path: "calendar", loadComponent: () => import("./shared/calendar/enhanced-calendar-container.component").then(m => m.EnhancedCalendarContainerComponent) },
      { path: "bookings", loadComponent: () => import("./features/bookings/bookings.component").then(m => m.BookingsComponent) },
      { path: "availability", loadComponent: () => import("./features/availability/availability.component").then(m => m.AvailabilityComponent) },
      { path: "event-types", loadComponent: () => import("./features/event-types/event-types.component").then(m => m.EventTypesComponent) },
      { path: "event-types/new", loadComponent: () => import("./features/event-types/new-event-type.component").then(m => m.NewEventTypeComponent) }
    ]
  },
  {
    path: "book/:username/:slug",
    loadComponent: () => import("./features/public-booking/public-booking.component").then(m => m.PublicBookingComponent)
  },
  // New public route for booking details
  {
    path: "booking/details/:bookingLink",
    loadComponent: () => import("./features/public-booking-details/public-booking-details.component").then(m => m.PublicBookingDetailsComponent)
  },
  { path: "**", redirectTo: "/dashboard" }
];
