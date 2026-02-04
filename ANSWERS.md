# ANSWERS.md

# 📝 Written Questions (10 points)

1. **OAuth Security** (2 pts): Explain the difference between OAuth 2.0 authorization code flow and implicit flow. Why is authorization code flow preferred for server-side applications?
2. **Token Management** (2 pts): How would you handle JWT token refresh in an Angular application without disrupting user experience?
3. **RxJS State Management** (2 pts): Compare using BehaviorSubject vs. a state management library (NgRx) for this application. What are the trade-offs?
4. **Calendar Conflicts** (2 pts): Design an algorithm to detect overlapping time slots when a user creates new availability rules.
5. **Scalability** (2 pts): How would you modify this architecture to support 10,000 concurrent users scheduling meetings?

# ANSWERS.md

## 1. OAuth Security (2 pts)

**Difference between OAuth 2.0 Authorization Code Flow and Implicit Flow:**

The authorization code flow is a two-step process where the client first receives an authorization code from the authorization server, then exchanges that code for an access token (and optionally a refresh token) via a secure server-to-server request. The implicit flow is a simplified, one-step process where the access token is returned directly to the client (typically a single-page application) without an intermediate authorization code.

**Why Authorization Code Flow is Preferred for Server-Side Applications:**

The authorization code flow with PKCE (Proof Key for Code Exchange) is preferred because it never exposes access tokens to the browser or user agent. Tokens are exchanged server-side where they can be kept confidential, reducing the risk of token leakage through browser history, referrer headers, or JavaScript access. This flow also supports refresh tokens, enabling longer-lived sessions without requiring user re-authentication. The implicit flow is deprecated in OAuth 2.1 due to security vulnerabilities, particularly token exposure in URLs and browser history.

## 2. Token Management (2 pts)

**JWT Token Refresh Strategy:**

Implement an automated token refresh mechanism using an HTTP interceptor that:
1. Intercepts 401 responses and attempts silent token refresh before failing the request
2. Maintains a refresh queue to prevent multiple simultaneous refresh attempts
3. Uses short-lived access tokens (15-30 minutes) with longer-lived refresh tokens
4. Implements exponential backoff for failed refresh attempts
5. Provides user-friendly timeout warnings before token expiration
6. Handles race conditions where multiple requests trigger refresh simultaneously

The refresh should occur transparently in the background, with failed requests automatically retried after successful token refresh. For critical operations, implement a retry mechanism with user notification only when refresh fails completely.

## 3. RxJS State Management (2 pts)

**BehaviorSubject vs. NgRx Trade-offs:**

**BehaviorSubject (Simple State Management):**
- *Pros*: Lightweight, minimal boilerplate, easier learning curve, direct integration with Angular, suitable for small to medium applications
- *Cons*: State mutations can become scattered, harder to debug state changes, no built-in devtools, manual immutability enforcement

**NgRx (Full State Management Library):**
- *Pros*: Predictable state changes with pure reducers, comprehensive devtools for debugging, built-in immutability, strong typing, suitable for complex applications with multiple state slices
- *Cons*: Significant boilerplate code, steeper learning curve, potential over-engineering for simple applications

For this scheduling application, a hybrid approach might be optimal: using NgRx for global appointment and user state, while employing simple BehaviorSubjects for local UI state within components.

## 4. Calendar Conflicts (2 pts)

**Overlapping Time Slot Detection Algorithm:**

The algorithm would:
1. Convert all time slots to a common timezone and comparable format (e.g., Unix timestamps or minutes from epoch)
2. Sort existing appointments by start time
3. For a new time slot, perform an interval tree search or binary search to find potentially overlapping appointments
4. Compare the new slot against each candidate using: `newStart < existingEnd && newEnd > existingStart`
5. Consider buffer times between appointments as part of the overlap calculation
6. Account for recurring appointments by expanding recurrence patterns into concrete instances for the relevant date range
7. Handle edge cases like zero-duration appointments, all-day events and timezone differences

For optimal performance with large datasets, use an interval tree data structure that supports O(log n + m) query time where n is total appointments and m is number of overlapping appointments found.

## 5. Scalability (2 pts)

**Architecture Modifications for 10,000 Concurrent Users:**

**Frontend:**
- Implement connection pooling and HTTP/2 for efficient multiplexing
- Use server-sent events or WebSockets for real-time updates instead of polling
- Implement client-side rate limiting and exponential backoff for retries
- Add request debouncing for calendar view changes and search operations

**Backend:**
- Implement horizontal scaling with load balancers distributing traffic across multiple instances
- Use Redis or similar for distributed session storage and caching
- Implement database read replicas for calendar queries
- Add message queues (RabbitMQ, Kafka) for asynchronous processing of calendar updates

**Database:**
- Implement database partitioning by user ID or date ranges
- Add composite indexes on frequently queried columns (user_id, start_time, end_time)
- Use materialized views for complex recurring appointment calculations
- Implement connection pooling at the database level

**Infrastructure:**
- Deploy with auto-scaling groups that scale based on CPU/memory utilization
- Implement CDN for static assets and potentially calendar view templates
- Add geographic load balancing for global user base
- Implement circuit breakers and bulkheads to prevent cascade failures

# 📝 Written Questions (20 Additional Points)

### Question W1: RxJS Memory Leaks (7 Points)

**Scenario:** Your Angular application has been running in production and users report that the browser becomes slow after extended use.

**Answer the following:**
- What are common causes of memory leaks in RxJS-based Angular applications?
- How would you detect and diagnose these leaks?
- What patterns would you use to prevent them?
- Provide code examples of problematic code and their fixed versions.

### Question W2: Scaling Calendar System (7 Points)

**Scenario:** Your calendar application now has 10,000+ users, each with 100+ events. The application is becoming slow.

**Answer the following:**
- What frontend optimization strategies would you implement?
- How would you implement virtual scrolling for large event lists?
- What caching strategies would you use?
- How would you structure the state to minimize re-renders?

### Question W3: Offline-First Architecture (6 Points)

**Scenario:** Users want to use the calendar application while offline and have changes sync when back online.

Answer the following:
- What technologies would you use (Service Workers, IndexedDB, etc.)?
- How would you handle conflict resolution for offline changes?
- Provide a high-level architecture for offline support.
- What RxJS patterns would help manage online/offline state?

## Answer W1: RxJS Memory Leaks (7 Points)

**Common Causes of Memory Leaks:**
Memory leaks in RxJS-based Angular applications typically occur when subscriptions are not properly cleaned up after components are destroyed. Common causes include: not unsubscribing from observables created in services or event emitters, long-running observables like intervals or timers that continue emitting after component destruction, event listeners created via `fromEvent` that remain active, nested subscriptions without proper flattening operators and subjects that hold references to component instances preventing garbage collection. Using `shareReplay` without a refCount or buffer size can also create lingering subscriptions.

**Detection and Diagnosis:**
To detect memory leaks, use browser DevTools to take and compare heap snapshots before and after component interactions, especially after navigation. Monitor memory usage trends in the performance tab. Use Angular DevTools to inspect component trees and identify components not being destroyed. Implement subscription tracking utilities that log active subscriptions and verify cleanup in `ngOnDestroy`. In development, add console logging to lifecycle hooks to trace component destruction. Use RxJS's `tap` operator to monitor observable activity.

**Prevention Patterns:**
Use Angular's `async` pipe in templates for automatic subscription management. Implement the `takeUntil` pattern with a subject that emits in `ngOnDestroy`. Apply `takeWhile` with a component state flag. Use finite operators like `first`, `take` and `takeUntil` where appropriate. Avoid nested subscriptions by using higher-order mapping operators (`switchMap`, `mergeMap`, `concatMap`). For shared observables, configure `shareReplay` with a refCount or limited buffer size. Consider using the `untilDestroyed` operator from community libraries for streamlined cleanup.

**Problematic code and fixed version:**

```typescript
//Problematic code Problematic code with memory leaks
@Component({...})
export class ProblemComponent implements OnInit {
  ngOnInit() {
    //Subscription never unsubscribed
    this.dataService.getData()
      .subscribe(data => this.data = data);
    
    //Interval leaks memory
    interval(1000)
      .subscribe(() => this.update());
    
    //Nested subscription
    this.route.params.subscribe(params => {
      this.service.fetch(params.id)
        .subscribe(result => this.result = result);
    });
  }
}

//Fixed code with proper cleanup
@Component({...})
export class FixedComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  ngOnInit() {
    //Using takeUntil for cleanup
    this.dataService.getData()
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => this.data = data);
    
    //Interval with cleanup
    interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.update());
    
    //Using switchMap to flatten
    this.route.params.pipe(
      switchMap(params => this.service.fetch(params.id)),
      takeUntil(this.destroy$)
    ).subscribe(result => this.result = result);
  }
  
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```
---

## Answer W2: Scaling Calendar System (7 Points)

**Frontend Optimization Strategies:**
Implement lazy loading for routes and feature modules to reduce initial bundle size. Use virtual scrolling for large event lists and calendar views. Adopt pagination or infinite scrolling for data-heavy interfaces. Optimize change detection with `OnPush` strategy and immutable data patterns. Implement `trackBy` functions in `*ngFor` loops to minimize DOM operations. Debounce user inputs for search and filtering. Use web workers for CPU-intensive tasks like event conflict detection or recurrence calculations. Implement server-side filtering, sorting and pagination to reduce data transfer. Use code splitting for larger components.

**Virtual Scrolling Implementation:**
Use Angular CDK's `CdkVirtualScrollViewport` or third-party libraries for virtual scrolling. Configure the viewport to render only visible items, recycling DOM elements during scrolling. For calendar views, implement custom virtualization that loads events only for visible dates, unloading data for dates out of view. This maintains performance regardless of total dataset size by keeping the rendered DOM element count constant.

**Caching Strategies:**
Implement a multi-tiered caching approach: in-memory caching with LRU eviction for frequently accessed data, IndexedDB for larger datasets and offline acces and HTTP response caching with `shareReplay`. Use stale-while-revalidate patterns to serve cached data immediately while fetching updates in the background. Implement cache invalidation based on timestamps, versioning, or manual triggers. Cache computed values like filtered event lists to avoid redundant processing.

**State Structure to Minimize Re-renders:**
Use normalized data stores (like NgRx Entity) to avoid data duplication. Separate UI state from domain data. Implement memoized selectors for efficient derived state computation. Adopt container-presenter patterns to isolate state management. Keep components small with `OnPush` change detection strategy. Use immutable data updates to enable shallow comparison. Structure component inputs as primitive values or flat objects where possible to optimize change detection.

---

## Answer W3: Offline-First Architecture (6 Points)

**Technologies for Offline Support:**
Use Service Workers for background synchronization, push notifications and asset caching. Implement IndexedDB for structured client-side storage of calendar data. Consider LocalForage as an IndexedDB wrapper for simplified API. Use the Cache API for static assets and API response caching. For synchronization, implement a custom sync engine or use PouchDB with CouchDB synchronization. Leverage Workbox for production-ready Service Worker management.

**Conflict Resolution for Offline Changes:**
Implement conflict resolution using vector clocks or version vectors to track change causality. For simple scenarios, use last-write-wins with server timestamps. For more complex cases, use operational transformation to merge conflicting changes. For user-facing conflicts, maintain a conflict queue and present resolution options when online, allowing users to choose between versions or merge manually. Consider CRDTs (Conflict-Free Replicated Data Types) for automatic conflict resolution in collaborative editing.

**High-Level Architecture for Offline Support:**
The architecture includes: a local data store (IndexedDB) for offline persistence, a sync service managing data synchronization, an operation queue for pending changes during offline periods, a connectivity service monitoring online/offline status and a conflict resolution module. Service Workers handle background sync and push updates. The UI reflects optimistic updates immediately, with synchronization occurring when connectivity is restored. The backend should support batch operations and conflict detection.

**RxJS Patterns for Online/Offline State Management:**
Create a connectivity service using `fromEvent` to monitor `online`/`offline` events, combined with `navigator.onLine`, emitting a boolean observable. Use `distinctUntilChanged` and `shareReplay` to share status across the application. Implement an offline queue with RxJS subjects and operators like `bufferWhen` to collect operations while offline and flush when online. Use `retryWhen` with exponential backoff for failed sync attempts. Create offline-aware HTTP interceptors that queue requests during offline periods. Use `exhaustMap` or `concatMap` to process sync operations sequentially when coming online.
