# Data Burner --- Full Project Blueprint & AI Development Prompt

**Project:** Data Burner\
**Version:** 1.0.0\
**Document type:** Product Blueprint + Technical Specification + Master
Development Prompt\
**Hosting:** GitHub Pages\
**Application type:** Installable Progressive Web App (PWA)\
**Languages:** English and বাংলা\
**Accounts:** No registration, no login\
**Architecture:** Static frontend + separately hosted, authorized
transfer/test endpoints\
**Primary target:** Android mobile browsers, with desktop support

------------------------------------------------------------------------

# PART A --- PRODUCT BLUEPRINT

## 1. Product Vision

Data Burner is an installable Internet utility that combines controlled
data transfer, internet speed testing, live network monitoring,
diagnostics, analytics, and session history in one privacy-conscious
application.

It must be a real working application, not a visual mockup. Every
displayed metric must be based on actual measurements or clearly
labelled estimates. Demo values must never be presented as live network
data.

### Product goals

1.  Let users transfer a selected amount of data through an explicitly
    identified and authorized endpoint.
2.  Measure download and upload throughput.
3.  Display live transfer speed and historical graphs.
4.  Measure latency and jitter using a documented test method.
5.  Keep local session history without requiring an account.
6.  Provide an installable PWA with useful offline capabilities.
7.  Protect users from accidental large data consumption.
8.  Work well on Android phones and adapt to desktop screens.

### Non-goals

-   It is not a mobile operator's official data-usage meter.
-   It cannot measure all traffic used by the phone or other apps.
-   It cannot guarantee background downloads after the PWA is closed or
    the device is locked.
-   GitHub Pages is not a backend, file-generation service, or transfer
    server.
-   It must not use random third-party websites as hidden bandwidth
    sinks.
-   It must not claim that browser APIs can expose measurements they do
    not provide.

## 2. Core Product Principles

-   **Real measurements only:** Never fabricate live speed, ping,
    jitter, usage, or connection status.
-   **Explicit consent:** Show the selected target, endpoint, estimated
    data use, and mobile-data warning before starting.
-   **Bounded transfers:** Enforce the requested target and a
    configurable safety ceiling.
-   **Transparent accounting:** Show application-level bytes transferred
    and explain that operator billing counters may differ.
-   **Privacy first:** No accounts, analytics trackers, advertising
    trackers, or hidden telemetry.
-   **Graceful degradation:** If a browser or endpoint lacks a
    capability, explain the limitation and disable or downgrade that
    feature.
-   **Accessible UI:** Keyboard accessible, readable contrast,
    reduced-motion support, and clear labels.
-   **Bilingual consistency:** All user-facing strings must be available
    in English and Bengali.

## 3. Target Users and Main Use Cases

1.  A user wants to consume a chosen amount of unused internet data.
2.  A user wants to test download and upload speed.
3.  A user wants to observe speed while a transfer is running.
4.  A user wants to compare network sessions.
5.  A user wants to diagnose connectivity or endpoint problems.
6.  A user wants an offline view of saved reports and settings.

## 4. Information Architecture

### Primary navigation

1.  **Home** --- dashboard and quick actions.
2.  **Burner** --- controlled data download.
3.  **Speed Test** --- download, upload, latency, and jitter tests.
4.  **Monitor** --- live network/transfer monitor.
5.  **More** --- analytics, history, scheduler, diagnostics, settings,
    and about.

### More section

-   Analytics
-   Session History
-   Session Replay
-   Scheduler
-   Network Diagnostics
-   Reports & Export
-   Settings
-   Privacy
-   About

On mobile, use a five-item bottom navigation. On desktop, use a
collapsible sidebar. Keep the active section obvious and preserve
navigation state where appropriate.

## 5. Dashboard Requirements

The Home dashboard should include:

### Live summary cards

-   Current download speed
-   Current upload speed
-   Average download speed
-   Average upload speed
-   Peak download speed
-   Peak upload speed
-   Latest ping
-   Latest jitter
-   Current session downloaded bytes
-   Current session uploaded bytes

Each metric must show its unit and data status: - `LIVE` --- currently
sampled - `LAST TEST` --- from a previous test - `ESTIMATED` --- derived
or approximate - `UNAVAILABLE` --- browser/endpoint does not support it

### Dashboard actions

-   Start Data Burner
-   Run Full Speed Test
-   Open Live Monitor
-   View Latest Session
-   Open Analytics

### Dashboard states

-   First launch / no history
-   Offline
-   Online but no test endpoint configured
-   Ready
-   Test running
-   Burner running
-   Error / endpoint unavailable

Never show sample values in a real production dashboard. If a design
preview uses sample values, label the entire preview as illustrative.

## 6. Data Burner Module

### 6.1 Target selection

Presets: - 100 MB - 500 MB - 1 GB - 2 GB - 5 GB - Custom amount

Use decimal units by default: - 1 MB = 1,000,000 bytes - 1 GB =
1,000,000,000 bytes

Optionally provide a settings toggle for binary units: - 1 MiB =
1,048,576 bytes - 1 GiB = 1,073,741,824 bytes

The UI must clearly identify which unit convention is selected.

### 6.2 Burner controls

-   Start
-   Pause
-   Resume
-   Stop
-   Restart
-   Auto-stop at target
-   Retry after recoverable failure
-   Confirm before starting a large transfer

### 6.3 Live burner information

-   Selected target
-   Downloaded bytes
-   Remaining bytes
-   Progress percentage
-   Current speed
-   Average speed
-   Peak speed
-   Elapsed time
-   Estimated remaining time
-   Current endpoint
-   Transfer state

### 6.4 Transfer accounting

Count bytes actually received by the application from the configured
endpoint. Do not count requested bytes as successfully received bytes.

For streamed responses: - Read the response body as a stream where
supported. - Count each received chunk. - Update the progress display. -
Stop requesting additional chunks when the target is reached. - Cancel
the reader/request when stopping. - Handle partial responses and failed
requests. - Avoid buffering a multi-gigabyte response fully in memory.

The application must clearly explain that HTTP/TLS overhead, retries,
other tabs, browser traffic, and mobile operating-system traffic can
cause the carrier's data counter to differ from the app's received-byte
count.

### 6.5 Target enforcement

-   Do not intentionally request more data than the remaining target.
-   Prefer bounded chunk requests or server-side range requests.
-   If a response may exceed the remaining target, cancel the stream
    once the target is reached.
-   Account for possible transport overhead separately; do not promise
    exact carrier billing usage.
-   Provide a small configurable safety margin only if technically
    necessary, and explain it.
-   Never silently continue after the selected target is reached.

### 6.6 Pause, resume, and recovery

Resume support depends on the endpoint: - Prefer HTTP Range requests. -
Verify `Accept-Ranges` / partial-content behavior. - Validate the
returned `Content-Range`. - Confirm that the resource is stable across
requests, ideally with an ETag or Last-Modified validator. - Persist
only the minimum session metadata needed to recover. - If resume cannot
be guaranteed, restart safely or ask the user.

A PWA may not continue transfers when closed, suspended, or when the
device locks. On next launch, show the previous session state and offer
a supported recovery action. Do not claim guaranteed background
execution.

## 7. Speed Test Module

### Test modes

-   Quick Test
-   Full Test
-   Download Only
-   Upload Only
-   Latency Only

### Download test

-   Use a configured test endpoint.
-   Use a controlled, documented payload or streaming endpoint.
-   Measure actual bytes received and elapsed time.
-   Show throughput over time and final average.
-   Use multiple connections only as an optional test mode, and disclose
    that it can produce results different from a single-stream test.

### Upload test

-   Upload generated test data to a configured endpoint that accepts and
    discards or safely handles it.
-   Do not upload personal files.
-   Enforce a user-visible upload size limit.
-   Stop and abort cleanly.
-   Ensure the endpoint has request-size and rate limits.

### Latency and jitter

-   Use a lightweight endpoint designed for repeated timing requests.
-   Measure request round-trip time using a monotonic timer such as
    `performance.now()`.
-   Define jitter calculation in documentation. For example, report the
    mean absolute difference between consecutive latency samples.
-   Browser request timing is not ICMP ping. Label it HTTP latency or
    application-level latency.
-   Packet loss may only be reported if the test protocol can reliably
    identify missing probes; otherwise show unavailable.

### Results

Every result should include: - Date and time - Endpoint name/region -
Download speed - Upload speed - HTTP latency - Jitter - Bytes
transferred - Test duration - Test mode - Browser support/limitations -
Result quality notes

## 8. Live Network Monitor

Monitor actual transfers initiated by this application. Do not imply
that it can monitor all device traffic.

### Metrics

-   Current download throughput
-   Current upload throughput
-   Average throughput
-   Peak throughput
-   Bytes in
-   Bytes out
-   Session elapsed time
-   HTTP latency samples
-   Jitter
-   Connection online/offline state

### Graphs

1.  Download speed
2.  Upload speed
3.  Combined download/upload
4.  Latency
5.  Optional data-volume timeline

### Graph controls

-   Last 1 minute
-   Last 5 minutes
-   Last 15 minutes
-   Full session
-   Pause visual updates
-   Resume visual updates
-   Clear graph
-   Export samples

Use a bounded in-memory ring buffer. Do not keep unlimited graph samples
in memory. Graph update interval should be configurable, with a sensible
default such as one second.

## 9. Advanced Analytics

### Speed analytics

-   Average
-   Minimum
-   Maximum/peak
-   Median, if enough samples exist
-   Download/upload ratio
-   Throughput variation

### Data analytics

-   Total downloaded
-   Total uploaded
-   Total transferred
-   Target versus received bytes
-   Per-session totals

### Time analytics

-   Session duration
-   Active transfer duration
-   Paused duration
-   Estimated completion time

### Network analytics

-   HTTP latency variation
-   Jitter using the documented formula
-   Connection interruptions
-   Endpoint failures
-   Network quality indicator based on transparent, documented
    thresholds

Do not present a proprietary quality score as an official carrier
rating.

### Historical analytics

-   Session list
-   Best download session
-   Best upload session
-   Session comparisons
-   Date filters
-   Session details

## 10. Scheduler

Scheduler configuration: - Start time - Target size - Maximum session
duration - Auto-stop - Repeat rule, if supported - Enabled/disabled
state - Cancel schedule

Important PWA limitation: - A static PWA cannot reliably wake itself and
start a transfer after being closed. - A schedule may run only while the
app is open and the browser remains active. - If the scheduled time
passes while the app is closed, show a missed-schedule notice on next
launch. - Do not claim background scheduling unless a separately
implemented native/background service genuinely supports it.

## 11. Auto Resume and Recovery

Recovery flow: 1. Detect request failure or loss of connectivity. 2.
Stop issuing new transfer requests. 3. Save session state safely. 4.
Show connection/recovery status. 5. Retry according to user settings. 6.
If supported, resume using verified HTTP Range requests. 7. If resume is
unsupported, ask whether to restart or stop. 8. Record recovery events
in session history.

Settings: - Automatic retry on/off - Maximum retry attempts - Retry
delay - Resume confirmation - Cancel recovery

Never create an endless retry loop.

## 12. Alerts and Safety

### Data alerts

-   50% progress
-   80% progress
-   90% progress
-   100% target reached
-   Transfer failure
-   Connection lost
-   Session completed

Allow users to customize thresholds.

### Safety controls

-   Explicit confirmation before large transfers
-   Wi-Fi-only preference where reliable detection is available
-   Mobile-data warning
-   Maximum target limit
-   Maximum session duration
-   Low-storage warning where supported
-   Battery warning where supported
-   Emergency Stop button
-   Stop all active requests
-   No automatic transfer on first launch

Browser network-type detection is not universally supported. If
Wi-Fi/cellular status cannot be reliably detected, show "Network type
unknown" and ask the user to confirm rather than guessing.

## 13. Session Replay

Save bounded samples for each completed or interrupted session: -
Timestamp - Download speed - Upload speed - Latency - Cumulative bytes -
Session state

Replay controls: - Play - Pause - Seek timeline - Playback speed -
Download graph - Upload graph - Latency graph - Compare sessions

Replay is a playback of recorded measurements, not a repeat of the
original network activity.

## 14. Network Diagnostics

-   Internet connectivity check
-   Configured endpoint reachability
-   DNS resolution test, if a suitable endpoint/API is available
-   HTTP latency
-   Download endpoint reliability
-   Upload endpoint reliability
-   Connection interruption history

Use only configured and authorized diagnostic endpoints. Explain that a
failed endpoint does not necessarily mean the entire internet connection
is down.

## 15. PWA Requirements

Required files: - `manifest.webmanifest` or `manifest.json` - `sw.js` -
App icons in required sizes - HTTPS hosting - Installable responsive web
app

PWA features: - Standalone display - App name and short name - Theme and
background colors - 192x192 and 512x512 icons - Maskable icon where
possible - App shortcuts - Offline app shell - Update detection and
user-friendly update prompt - Install guidance for browsers that do not
expose an install prompt

### Offline mode

Available offline: - App shell - Dashboard layout - Saved history -
Analytics from saved sessions - Settings - Previously exported reports

Unavailable offline: - New speed tests - Data transfers - Online
diagnostics - Endpoint checks

Do not cache large transfer payloads. Do not cache sensitive or
transient API responses unnecessarily.

## 16. Bilingual System

Languages: - English (`en`) - Bengali (`bn`)

Requirements: - Default language: English - User can switch language in
Settings - Save language preference locally - All buttons, labels,
errors, dialogs, tooltips, notifications, and empty states must be
translated - Use locale-aware date and number formatting - Use Noto Sans
Bengali or a suitable system fallback for Bengali - Keep technical units
consistent

Suggested files: - `locales/en.json` - `locales/bn.json`

No user-facing text should be hardcoded inside feature modules. Use a
centralized translation function.

## 17. Settings

### Appearance

-   Dark
-   Light
-   System
-   Accent color
-   Reduced motion

### Language

-   English
-   বাংলা

### Network

-   Endpoint configuration
-   Graph sample interval
-   Test duration
-   Retry count
-   Retry delay

### Data control

-   Default target
-   Default unit
-   Auto-stop
-   Alert thresholds
-   Maximum transfer size
-   Wi-Fi-only preference

### Storage

-   History retention
-   Export data
-   Clear cache
-   Delete all local data

### About

-   App name
-   Version
-   Build information
-   GitHub repository
-   Privacy policy
-   Open-source license

## 18. Privacy and Security

-   No login or registration.
-   No personal profile.
-   No third-party analytics or advertising trackers.
-   No hidden network transfers.
-   No API secrets embedded in frontend code.
-   HTTPS only for configured endpoints.
-   Validate endpoint configuration.
-   Do not accept arbitrary user-supplied URLs for automatic large
    transfers without warnings and validation.
-   Use safe DOM APIs; avoid injecting untrusted HTML.
-   Apply Content Security Policy where feasible.
-   Avoid storing full downloaded payloads.
-   Store only necessary session metadata and graph samples.
-   Provide clear-history and delete-all-data controls.
-   Explain that endpoint operators may receive IP address and request
    metadata as part of normal network communication.

## 19. Browser and Device Compatibility

Primary target: - Android Chrome

Additional targets: - Android Edge - Samsung Internet - Desktop Chrome -
Desktop Edge - Firefox and Safari on a best-effort basis

Feature detection is mandatory. Do not rely on browser name alone. If a
feature is unavailable, show a clear limitation message and provide a
fallback when possible.

## 20. Technical Stack

Frontend: - HTML5 - CSS3 - Vanilla JavaScript with ES modules

Charts: - Chart.js or a similarly lightweight chart library

Networking: - Fetch API - ReadableStream where supported -
AbortController - Performance API - Resource Timing API where applicable

Storage: - IndexedDB for sessions and graph samples - LocalStorage for
small preferences - Cache Storage for static app assets

PWA: - Web App Manifest - Service Worker

Hosting: - GitHub Pages

External service: - A separately hosted, authorized transfer/test
endpoint supporting the required methods and CORS configuration

Avoid adding a large framework unless a clear project need justifies it.
Keep dependencies minimal and document every dependency.

## 21. Endpoint Contract

The frontend must not assume that arbitrary public endpoints are
suitable. Define and document a configurable endpoint contract.

### Download endpoint requirements

-   HTTPS
-   CORS response headers allowing the deployed frontend origin
-   Streaming response support
-   Optional HTTP Range support
-   Stable resource identity for resume
-   Appropriate cache-control headers
-   Transfer size limits
-   Rate limiting
-   Clear service ownership and acceptable-use policy

### Upload endpoint requirements

-   HTTPS
-   CORS preflight support
-   Accepts generated test payloads only
-   Enforces maximum request size
-   Discards or safely handles test data
-   Rate limiting
-   Does not store user payloads
-   Returns bytes accepted and request timing metadata where appropriate

### Latency endpoint requirements

-   Lightweight response
-   CORS support
-   No caching of probe responses
-   Documented request method
-   Reasonable rate limits

### Endpoint configuration

Keep endpoint URLs in a single configuration module. Provide safe
placeholder values until the operator supplies real endpoints. The
application must show "Endpoint not configured" instead of silently
substituting a random server.

Do not put private keys, credentials, or server secrets in GitHub Pages
frontend code.

## 22. Data Model

Use IndexedDB with versioned schema migrations.

Suggested object stores:

### `sessions`

-   `id`
-   `type`
-   `targetBytes`
-   `downloadedBytes`
-   `uploadedBytes`
-   `startedAt`
-   `endedAt`
-   `durationMs`
-   `status`
-   `endpointId`
-   `settingsSnapshot`
-   `errorSummary`

### `samples`

-   `id`
-   `sessionId`
-   `timestamp`
-   `downloadBps`
-   `uploadBps`
-   `latencyMs`
-   `cumulativeDownloadedBytes`
-   `cumulativeUploadedBytes`

### `settings`

-   `key`
-   `value`

### `schedules`

-   `id`
-   `enabled`
-   `startAt`
-   `targetBytes`
-   `maxDurationMs`
-   `repeatRule`
-   `createdAt`

### `events`

-   `id`
-   `sessionId`
-   `timestamp`
-   `type`
-   `messageCode`
-   `metadata`

Add indexes for session date, session type, and sample session ID. Apply
retention limits so history cannot grow without bound.

## 23. Calculation Rules

### Throughput

`bits per second = received bytes × 8 ÷ elapsed seconds`

`Mbps = bits per second ÷ 1,000,000`

`MB/s = bytes per second ÷ 1,000,000`

Use monotonic timing (`performance.now()`) for elapsed intervals where
possible.

### Average speed

`average throughput = total successfully transferred bytes × 8 ÷ active transfer time`

Clearly distinguish: - Active transfer average - Whole-session average,
including pauses

### Progress

`progress % = successfully received target bytes ÷ target bytes × 100`

Clamp display to 100%, but retain actual byte accounting and show any
discrepancy.

### Remaining time

`estimated remaining time = remaining bytes ÷ recent average bytes per second`

If speed is zero or insufficient samples exist, show "Calculating" or
"Unavailable".

### Jitter

Document the chosen formula. A practical application-level measure is
the mean absolute difference between consecutive latency samples. Do not
call it an ICMP jitter measurement.

### Latency

Use application-level HTTP round-trip timing. Label it HTTP latency, not
ICMP ping.

## 24. Suggested Repository Structure

``` text
data-burner/
├── index.html
├── manifest.webmanifest
├── sw.js
├── README.md
├── LICENSE
├── .nojekyll
│
├── assets/
│   ├── icons/
│   ├── images/
│   └── fonts/
│
├── css/
│   ├── base.css
│   ├── layout.css
│   ├── components.css
│   ├── dashboard.css
│   ├── burner.css
│   ├── charts.css
│   ├── analytics.css
│   └── responsive.css
│
├── js/
│   ├── app.js
│   ├── router.js
│   ├── i18n.js
│   ├── dashboard.js
│   ├── navigation.js
│   ├── storage/
│   │   ├── db.js
│   │   ├── migrations.js
│   │   └── preferences.js
│   ├── burner/
│   │   ├── engine.js
│   │   ├── controller.js
│   │   ├── accounting.js
│   │   └── recovery.js
│   ├── network/
│   │   ├── monitor.js
│   │   ├── speedtest.js
│   │   ├── latency.js
│   │   ├── diagnostics.js
│   │   └── endpoints.js
│   ├── analytics/
│   │   ├── calculations.js
│   │   ├── charts.js
│   │   ├── replay.js
│   │   └── reports.js
│   ├── scheduler.js
│   ├── alerts.js
│   ├── safety.js
│   ├── history.js
│   ├── settings.js
│   └── utils.js
│
├── locales/
│   ├── en.json
│   └── bn.json
│
├── config/
│   └── app-config.js
│
└── tests/
    ├── calculations.test.js
    ├── storage.test.js
    ├── burner.test.js
    └── safety.test.js
```

The exact structure may be adjusted if the implementation remains
modular, understandable, and compatible with GitHub Pages.

## 25. UI/UX Design System

### Visual direction

-   Premium, modern utility dashboard
-   Dark mode as the initial default
-   Light mode fully supported
-   Deep navy/charcoal surfaces
-   Electric green for active/download states
-   Blue for upload states
-   Amber for warnings
-   Red for stop/error states
-   Subtle borders and restrained shadows
-   Clear data hierarchy
-   Avoid excessive glow, gradients, and animation

### Responsive behavior

Mobile: - Five-item bottom navigation - Single-column metric cards where
necessary - Large touch targets - Sticky session controls when useful -
Graphs sized for narrow screens

Desktop: - Sidebar navigation - Multi-column dashboard - Larger graph
area - Keyboard shortcuts only where documented

### Accessibility

-   Semantic HTML
-   Keyboard navigation
-   Visible focus indicators
-   Accessible names for icon buttons
-   Sufficient contrast
-   Reduced-motion support
-   No color-only status communication
-   Screen-reader-friendly progress updates without excessive
    announcements

## 26. Error Handling

Provide clear messages for: - No internet connection - Endpoint not
configured - Endpoint unreachable - CORS blocked - Upload rejected -
Download interrupted - Range resume unsupported - Storage
unavailable/full - Browser feature unsupported - User cancelled - Target
reached - Session timed out

Errors should include: - What happened - Whether data transfer is still
active - What data was successfully transferred - What the user can do
next

Never hide a failed test behind a fake result.

## 27. Development Phases

The release scope is the complete Version 1.0, but implementation should
be built and tested in phases.

### Phase 1 --- Foundation

-   Repository setup
-   Responsive shell
-   Navigation
-   Theme system
-   Bilingual system
-   IndexedDB foundation

### Phase 2 --- PWA

-   Manifest
-   Icons
-   Service worker
-   Offline shell
-   Install/update experience

### Phase 3 --- Data Burner

-   Endpoint configuration
-   Target selection
-   Streaming transfer
-   Byte accounting
-   Progress
-   Stop/pause
-   Safety limits

### Phase 4 --- Speed Test and Monitor

-   Download test
-   Upload test
-   HTTP latency
-   Jitter
-   Live samples
-   Graphs

### Phase 5 --- Analytics

-   Calculations
-   History
-   Replay
-   Comparison
-   CSV/PDF export

### Phase 6 --- Scheduler and Recovery

-   In-app scheduler
-   Retry
-   Range-based resume where supported
-   Missed schedule handling

### Phase 7 --- Diagnostics and Polish

-   Diagnostics
-   Alerts
-   Accessibility
-   Performance
-   Error handling
-   Browser compatibility

### Phase 8 --- Release

-   Full test checklist
-   GitHub Pages deployment
-   README
-   Privacy policy
-   Release notes
-   Version 1.0.0

## 28. Acceptance Criteria

Version 1.0 is ready only when:

1.  The app loads correctly from its GitHub Pages URL, including project
    subpaths.
2.  The PWA can be installed on supported browsers.
3.  The offline app shell loads without network access.
4.  English and Bengali translations cover the complete UI.
5.  No login or account is required.
6.  Burner transfers use a configured, authorized endpoint.
7.  The app counts actual received bytes.
8.  The target is enforced and the transfer stops at the limit.
9.  Pause/stop controls cancel active requests appropriately.
10. Resume works only when the endpoint supports and validates it.
11. Upload tests use generated data and enforce size limits.
12. Speed graphs use actual measured samples.
13. HTTP latency is not mislabeled as ICMP ping.
14. Session history survives app restarts.
15. Session replay uses saved samples.
16. CSV export works.
17. PDF export works or is clearly marked as a later optional capability
    if a reliable implementation is not included.
18. Safety warnings appear before large transfers.
19. Emergency Stop cancels all active transfer/test operations.
20. Unsupported browser features are clearly identified.
21. No fake metrics or hidden network transfers exist.
22. No secrets are exposed in frontend files.
23. No critical console errors remain.
24. The README explains deployment and endpoint setup.

## 29. Release Checklist

-   [ ] Repository structure complete
-   [ ] All navigation pages implemented
-   [ ] Responsive mobile and desktop UI
-   [ ] English translations complete
-   [ ] Bengali translations complete
-   [ ] Dark and light themes
-   [ ] IndexedDB schema and migrations
-   [ ] PWA manifest and icons
-   [ ] Service worker and offline shell
-   [ ] Data Burner with real endpoint
-   [ ] Accurate byte accounting
-   [ ] Target enforcement
-   [ ] Pause and stop
-   [ ] Resume validation
-   [ ] Download speed test
-   [ ] Upload speed test
-   [ ] HTTP latency and jitter
-   [ ] Live network graphs
-   [ ] Analytics and session comparison
-   [ ] Scheduler and missed-schedule handling
-   [ ] Alerts and safety controls
-   [ ] Session replay
-   [ ] Diagnostics
-   [ ] CSV/PDF reporting
-   [ ] Privacy and About pages
-   [ ] GitHub Pages deployment tested
-   [ ] Android installation tested
-   [ ] Offline mode tested
-   [ ] README and release notes complete

------------------------------------------------------------------------

# PART B --- MASTER AI DEVELOPMENT PROMPT

The following prompt is intended for an AI coding agent or developer.
Use it together with this blueprint.

## 30. Master Prompt

You are a senior frontend engineer, PWA architect, JavaScript engineer,
UI/UX designer, and software tester.

Build a complete, production-minded web application named **Data
Burner**, version **1.0.0**, following every applicable requirement in
this blueprint.

### A. Project objective

Create a polished, installable Progressive Web App that combines:

-   Controlled data download / Data Burner
-   Download speed testing
-   Upload speed testing
-   Application-level latency and jitter testing
-   Live network monitoring
-   Real-time graphs
-   Advanced analytics
-   Session history
-   Session replay
-   In-app scheduler
-   Auto retry and supported resume
-   Data alerts and safety controls
-   Network diagnostics
-   CSV and PDF reporting where implemented
-   English and Bengali language support
-   Offline dashboard and saved-history access

The result must be a real functional application, not a static mockup.

### B. Fixed project decisions

-   App name: Data Burner
-   Version: 1.0.0
-   Hosting: GitHub Pages
-   App type: PWA
-   Languages: English and Bengali
-   Accounts: none
-   Storage: IndexedDB and LocalStorage
-   Frontend: HTML, CSS, vanilla JavaScript ES modules
-   Charts: Chart.js or another lightweight documented chart library
-   Backend: no custom account backend
-   Transfer service: separately hosted, authorized endpoints
-   Initial theme: premium dark
-   Also support light and system themes
-   Mobile-first, with desktop adaptation

Do not add a login system, user profile, tracking system, advertising
SDK, or unnecessary backend.

### C. Engineering requirements

1.  Use modular, maintainable JavaScript.
2.  Keep UI, state, networking, storage, calculations, and chart
    rendering separated.
3.  Use semantic HTML and accessible controls.
4.  Use feature detection for browser APIs.
5.  Use AbortController to cancel active requests.
6.  Use streaming responses where supported.
7.  Avoid loading large transfer payloads fully into memory.
8.  Use IndexedDB for session history and graph samples.
9.  Use LocalStorage only for small preferences.
10. Use a bounded graph-sample buffer.
11. Handle errors and offline states explicitly.
12. Make all paths work when deployed under a GitHub Pages project
    subpath.
13. Do not assume the site is hosted at the domain root.
14. Do not expose server secrets or private keys.
15. Keep external dependencies minimal and documented.

### D. Real-data integrity

This requirement is mandatory:

-   Never invent download speed, upload speed, ping, jitter, data usage,
    or connection state.
-   Never leave placeholder numbers in production UI.
-   Label old results as previous results.
-   Label derived values as estimates.
-   Label unavailable metrics as unavailable.
-   Use actual bytes received for download accounting.
-   Use actual bytes sent/accepted as far as the upload endpoint can
    confirm.
-   Distinguish HTTP latency from ICMP ping.
-   Explain measurement limitations.
-   Do not claim that the application can monitor all traffic on the
    user's phone.

If endpoints are not configured, show a clear setup state. Do not
silently use an arbitrary third-party host.

### E. Data Burner requirements

Implement: - 100 MB, 500 MB, 1 GB, 2 GB, 5 GB presets - Custom target -
Start, pause, resume, stop, restart - Progress percentage - Downloaded
and remaining bytes - Current, average, and peak speed - Elapsed and
estimated remaining time - Auto-stop at target - Failure handling -
Retry handling - Session history - Large-transfer confirmation -
Mobile-data warning - Emergency Stop

Enforce target limits based on actual received bytes. Use streaming and
cancellation. Do not intentionally download beyond the selected target.
Explain unavoidable transport overhead and differences from carrier
usage counters.

Implement resume only after verifying that the endpoint supports Range
requests and that the resource identity is stable. If not supported,
explain the limitation and offer a safe restart.

### F. Endpoint requirements

Create a centralized endpoint configuration file with clearly named
placeholders.

The frontend must support configured: - Download endpoint - Upload
endpoint - Latency endpoint - Optional endpoint health-check URL

Document required: - HTTPS - CORS - Streaming - Range support for
resumable downloads - Upload size limits - Rate limits - Cache
behavior - Server ownership - Acceptable use

Do not create a fake endpoint and do not pretend GitHub Pages can
process uploads or generate large files. If no endpoint is supplied,
complete the frontend in a clearly labelled unconfigured state and
document exactly what endpoint must be supplied.

### G. Speed Test and Network Monitor

Implement: - Download test - Upload test - HTTP latency test - Jitter
calculation with documented formula - Current and average throughput -
Peak throughput - Bytes in and out - Connection status - Live graph
samples - Graph time-range selection - Session-based measurements

Use a monotonic clock for durations. Do not label HTTP request timing as
ICMP ping.

### H. Analytics and History

Implement: - Session records - Graph samples - Session comparisons -
Best-session summaries - Date filtering - Session replay - CSV export -
PDF report if a reliable client-side method is included

Use a versioned IndexedDB schema and migrations. Add retention controls
and protect against unbounded storage growth.

### I. Scheduler and recovery

Implement an in-app scheduler that works while the app is open and
active. If the scheduled time passes while the app is closed, show a
missed-schedule notice on next launch.

Do not claim that a static PWA can reliably wake itself in the
background.

Implement bounded retry and supported Range resume. Never retry
indefinitely.

### J. PWA

Implement: - Web app manifest - App icons - Service worker - Offline app
shell - Standalone display - Theme colors - App shortcuts - Update
detection - User-friendly update prompt - Install instructions when
native install prompt is unavailable

Do not cache large transfer payloads. Do not claim offline speed
testing.

### K. Bilingual system

Use centralized English and Bengali translation dictionaries. All
user-facing strings must be translated, including: - Navigation -
Buttons - Labels - Tooltips - Empty states - Alerts - Dialogs - Errors -
Settings - Reports where applicable

Persist the selected language locally.

### L. UI design

Create a premium utility dashboard: - Deep navy / charcoal dark theme -
Electric green download accent - Blue upload accent - Amber warnings -
Red stop/error state - Clean cards - High-quality graphs - Clear
typography - Responsive layout - Five-item mobile bottom navigation -
Desktop sidebar - Accessible touch targets - Reduced-motion support

Avoid clutter, fake data, excessive gradients, and distracting
animations.

### M. Security and privacy

-   No login
-   No tracking
-   No advertising
-   No hidden transfers
-   No private secrets in frontend
-   HTTPS-only configured endpoints
-   Safe DOM rendering
-   Validate configuration
-   Clear local data controls
-   Explain endpoint data exposure
-   Limit transfer sizes and request rates

### N. Testing

Write tests for: - Unit conversion - Throughput calculations - Average
and peak calculations - Progress calculations - Target enforcement -
Retry limits - Resume validation - IndexedDB storage - Session
recovery - Safety limits

Manually test: - Android Chrome - PWA installation - Offline shell -
GitHub Pages project subpath - Large transfer cancellation - Endpoint
failure - Bengali and English UI - Dark and light themes

### O. Deliverables

Produce: 1. Complete source code. 2. All required HTML, CSS, and
JavaScript modules. 3. PWA manifest. 4. Service worker. 5. App icons or
a clearly documented icon source. 6. English and Bengali dictionaries.
7. IndexedDB schema and migrations. 8. Endpoint configuration template.
9. Automated tests. 10. README with setup and GitHub Pages deployment.
11. Endpoint setup and CORS documentation. 12. Privacy policy draft. 13.
Version 1.0.0 release checklist.

### P. Development workflow

Work in this order:

1.  Inspect the repository and existing files before changing anything.
2.  Identify the current branch and project structure.
3.  Create a short implementation plan.
4.  Build the UI shell and navigation.
5.  Implement theme and translations.
6.  Implement storage.
7.  Implement PWA.
8.  Implement endpoint configuration.
9.  Implement Data Burner.
10. Implement Speed Test and Monitor.
11. Implement Analytics, History, and Replay.
12. Implement Scheduler, Recovery, Alerts, and Safety.
13. Add Diagnostics and Reports.
14. Run tests and fix issues.
15. Verify GitHub Pages deployment paths.
16. Update README and release notes.

Do not stop after producing a plan or a screenshot. Implement the
working project.

If a required external endpoint is missing, finish all
endpoint-independent work, provide a clearly labelled endpoint
configuration, and list the exact remaining integration requirements. Do
not fabricate successful network tests.

Before declaring completion, provide: - What was implemented - What was
tested - What remains dependent on external endpoints - How to deploy to
GitHub Pages - Known browser/PWA limitations

**Final quality rule:** A smaller feature that works honestly is better
than a large feature that displays fake results. The application must be
transparent, safe, maintainable, and genuinely useful.

------------------------------------------------------------------------

# PART C --- DEPLOYMENT AND OPERATIONS

## 31. GitHub Pages Deployment

1.  Create a GitHub repository named `data-burner`.
2.  Upload the project files to the repository.
3.  Ensure the app uses relative or correctly configured base paths.
4.  Open repository Settings.
5.  Open Pages.
6.  Select deployment from the intended branch and folder, or use a
    GitHub Actions Pages workflow.
7.  Deploy.
8.  Open the published HTTPS URL.
9.  Test PWA installation.
10. Test offline behavior.
11. Configure authorized endpoint URLs in the frontend configuration.
12. Test CORS and transfer limits.

Never commit private server credentials.

## 32. Configuration Checklist

Before real transfer testing, the project owner must supply:

-   [ ] Download endpoint URL
-   [ ] Upload endpoint URL
-   [ ] Latency endpoint URL
-   [ ] Allowed frontend origin in CORS
-   [ ] Maximum download size
-   [ ] Maximum upload size
-   [ ] Range request support decision
-   [ ] Rate-limit policy
-   [ ] Endpoint ownership and acceptable-use confirmation
-   [ ] Endpoint health-check method

## 33. Privacy Policy --- Required Topics

The privacy page must explain: - No account or registration is
required. - Session history is stored locally. - Users can delete local
history. - Network tests communicate with configured endpoints. -
Endpoint operators may see normal request metadata such as IP address
and request time. - No claim is made that all device traffic is
measured. - Browser and operating-system limitations apply. - How to
contact the project maintainer, if contact information is supplied.

Do not invent a maintainer email or legal business address.

## 34. Versioning

Use semantic versioning: - `1.0.0` --- first complete release - `1.0.1`
--- bug fixes - `1.1.0` --- compatible feature additions - `2.0.0` ---
breaking architecture or data changes

Keep IndexedDB migrations compatible with previous releases. Back up or
preserve user history where feasible during upgrades.

------------------------------------------------------------------------

# FINAL PROJECT DEFINITION

**Data Burner 1.0.0** is a bilingual, account-free, installable PWA
hosted on GitHub Pages. It provides controlled data downloads through an
authorized endpoint, speed testing, live transfer monitoring, analytics,
session history and replay, in-app scheduling, recovery, alerts,
diagnostics, and offline access to saved information.

Its most important promise is accuracy: it must show what it actually
measured, explain what it cannot measure, and never disguise a
limitation or placeholder as a real result.
