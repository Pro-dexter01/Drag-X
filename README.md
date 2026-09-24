# Drag X

DRAG X — PREMIUM SENSITIVITY CALIBRATOR

COMPLETE PRODUCTION IMPLEMENTATION

IMPORTANT:

THIS IS A MANDATORY IMPLEMENTATION TASK.

DO NOT JUST EXPLAIN WHAT SHOULD BE DONE.

DO NOT GIVE ME A PLAN.

DO NOT CREATE A MOCKUP.

DO NOT CREATE FAKE API RESPONSES.

DO NOT CREATE FAKE DEVICE DATA.

DO NOT CREATE FAKE ANALYTICS.

DO NOT CREATE FAKE PAYMENT CONFIRMATIONS.

INSPECT THE EXISTING PROJECT, MODIFY THE ACTUAL FILES, CONNECT EVERYTHING PROPERLY, RUN THE PROJECT, TEST IT, AND FIX ERRORS.

Preserve useful existing functionality only where it does not conflict with this specification.

1. PRODUCT IDENTITY

Product name:

DRAG X

Tagline:

PRECISION SENSITIVITY CALIBRATION

DRAG X is a premium, device-aware Free Fire sensitivity calibration platform.

The primary purpose is:

DEVICE ↓ HARDWARE ANALYSIS ↓ PERFORMANCE ANALYSIS ↓ SENSITIVITY CALIBRATION ↓ FREE FIRE SETTINGS

There is NO Basic plan.

There is NO free calibration.

There is NO free sensitivity generator.

Normal users require active Premium access before they can use the protected calibration engine.

ADMIN users are the only exception.

2. PREMIUM-ONLY PRODUCT

DRAG X is fundamentally a Premium product.

Remove the concept of:

Basic calibration

Free sensitivity generation

Free Premium-equivalent results

Free calibration profiles

The user-facing product should guide users toward Premium access.

Recommended flow:

LANDING PAGE ↓ VIEW PREMIUM PLANS ↓ SELECT PLAN ↓ BUY NOW ↓ WHATSAPP PURCHASE FLOW ↓ ADMIN CONFIRMS PAYMENT ↓ PREMIUM ACTIVATED ↓ USER ACCESSES CALIBRATOR ↓ DEVICE ANALYSIS ↓ CALIBRATION ↓ RESULT

Clicking BUY does NOT activate Premium.

Only Admin-confirmed activation creates Premium entitlement.

3. ADMIN BYPASS

Authenticated Admin users can use the complete Premium calibration engine without purchasing Premium.

Admin access must be determined by secure server-side authorization.

Do NOT simply hide payment restrictions from Admin users.

Backend rule:

IF authenticated user is authorized Admin → allow Premium calibration.

ELSE → require active Premium entitlement.

4. REMOVE UNNECESSARY FEATURES

Remove or disable:

User-to-user chat

Socket.io community chat

Community posts

Social feed

HUD marketplace

HUD community

Community profiles

Unnecessary social systems

Unnecessary public accounts

Unnecessary user management features

DRAG X is NOT a social network.

The product focuses on:

PREMIUM DEVICE SENSITIVITY CALIBRATION

5. USER ACCOUNT REQUIREMENT

Do NOT force ordinary users to create an account simply to browse the landing page or Premium pricing.

The purchase flow can begin without a traditional account.

However, Premium entitlement must ultimately be associated with a secure identifier that the backend can verify.

Do not use:

localStorage as the source of truth

browser-only Premium flags

URL parameters

client-side expiration values

The backend/database must control Premium entitlement.

If the existing architecture requires authenticated users for entitlement management, implement a lightweight secure user identity system without unnecessarily increasing friction.

6. ADMIN ACCOUNT SYSTEM

Create a REAL persistent Admin authentication system.

Admin must be able to:

CREATE ADMIN ACCOUNT ↓ LOGIN ↓ ACCESS /admin ↓ USE ADMIN DASHBOARD

Admin account data must be stored persistently in the database.

IMPORTANT:

Once an Admin creates an account, it must NOT disappear after:

page refresh

browser restart

logout

returning later

application restart

production deployment

server restart

The account must remain stored in the production database.

Do NOT store Admin accounts only in:

React state

localStorage

sessionStorage

static JSON

frontend code

temporary memory

7. ADMIN REGISTRATION

Provide a secure Admin registration flow.

Example:

/admin/register

Fields:

Admin name/username

Email

Password

Confirm password

Validate all fields.

Passwords must be securely hashed server-side.

Never store plaintext passwords.

After successful registration:

→ persist Admin in database → create secure authentication/session → redirect to Admin dashboard

Do not create a new Admin database record every time the page is refreshed.

8. ADMIN LOGIN

Admin login route:

/admin/login

Admin enters:

EMAIL / USERNAME PASSWORD

Backend verifies credentials.

Successful login:

→ create secure session/token → authorize Admin → redirect to /admin

Invalid credentials:

→ reject login → show safe error message

Do not expose whether internal database records exist unnecessarily.

9. ADMIN SESSION PERSISTENCE

Admin authentication must survive normal page navigation and refresh.

If the Admin closes and reopens the site while their authentication session is still valid, the system should restore the session securely.

Use secure authentication mechanisms appropriate for the architecture.

Prefer:

HTTP-only secure cookies

server-side sessions or secure token architecture

secure expiration/refresh handling

Do NOT store authentication secrets in localStorage unless there is a compelling architecture-specific reason.

10. ADMIN SECURITY

Protect:

/admin

and every Admin API endpoint.

A normal user visiting:

/admin

must NOT receive the Admin dashboard.

The backend must verify Admin authorization.

Do NOT rely only on:

hidden buttons

frontend route guards

obscure URLs

localStorage roles

query parameters

Every sensitive Admin operation must be protected server-side.

11. ADMIN ACCOUNT PERSISTENCE

The Admin database record should contain appropriate fields such as:

ID

name/username

email

password hash

role

created timestamp

updated timestamp

last login

account status

Use:

role = ADMIN

for authorized Admin accounts.

Never trust a role supplied by the frontend.

12. ADMIN PASSWORD SECURITY

Implement:

password hashing

minimum password requirements

secure login handling

session expiration

logout

protection against obvious brute-force abuse

Never expose:

password hashes

session secrets

API keys

internal credentials

to the frontend.

13. USER-FACING DESIGN

USER COLORS:

BLACK + NEON GREEN

ONLY.

Absolutely NO:

blue

cyan

purple

red

multicolor gradients

This applies to:

buttons

text

borders

icons

glows

shadows

animations

loading states

hover states

progress indicators

The user interface should feel like a premium futuristic calibration machine.

14. MATRIX BACKGROUND

Create a highly visible continuous Matrix-style falling-code animation.

Use MANY independent streams.

The streams must vary in:

position

speed

length

density

opacity

delay

character sequence

The entire screen should have a continuous digital-code atmosphere.

Do NOT create:

one stream

a few lines

barely visible characters

one repeated animation

Use layered rendering:

FALLING CODE ↓ DARK CONTRAST LAYER ↓ USER INTERFACE

Keep the interface readable.

Optimize the animation for mobile devices.

15. PREMIUM LANDING PAGE

The landing page should immediately communicate that DRAG X is a Premium calibration system.

Display:

DRAG X

PRECISION SENSITIVITY CALIBRATION

Supporting text:

DEVICE-OPTIMIZED FREE FIRE SENSITIVITY

Primary CTA:

GET PREMIUM

Secondary CTA where appropriate:

ADMIN LOGIN

Do not advertise a free/basic calibration.

16. PREMIUM PRICING

Display the Admin-configured Premium plans.

Plans:

DAILY WEEKLY MONTHLY

Example only:

Daily — ₦X Weekly — ₦X Monthly — ₦X

The actual values must come from the backend.

Never hard-code prices into the frontend.

17. PREMIUM PLANS

Durations:

DAILY → 24 hours

WEEKLY → 7 days

MONTHLY → 30 days

The Admin can change prices.

Plan duration remains:

Daily = 24 hours Weekly = 7 days Monthly = 30 days

unless a future duration configuration is intentionally added.

18. ADMIN PAYMENT CONTROL

Create:

/admin/payments

Admin can edit:

Daily price

Weekly price

Monthly price

Currency

WhatsApp purchase destination

Payment instructions

Optional purchase message

Changes must be stored in the backend/database.

No source-code editing should be required.

No redeployment should be required.

19. PAYMENT BACKEND SOURCE OF TRUTH

Backend/database controls:

prices

currency

WhatsApp destination

payment instructions

plan configuration

Frontend only retrieves the public-safe configuration.

Never trust frontend-supplied prices.

20. BUY NOW

Every plan has:

BUY NOW

When clicked:

Identify selected plan.

Retrieve current plan information.

Generate purchase message.

Open Admin-configured WhatsApp destination.

Example:

Hello Admin 👋

I want to buy the Premium Weekly Plan.

Price: ₦2,000

Please assist me with payment.

The actual plan, price and currency must be generated dynamically.

21. PAYMENT DOES NOT AUTOMATICALLY ACTIVATE PREMIUM

IMPORTANT:

BUY NOW does NOT activate Premium.

Current system:

USER ↓ SELECT PLAN ↓ BUY NOW ↓ WHATSAPP ↓ PAYMENT ↓ ADMIN CONFIRMS PAYMENT ↓ PREMIUM ACTIVATED

Never show:

PAYMENT SUCCESSFUL

unless an actual payment provider confirms a transaction.

22. ADMIN PREMIUM ACTIVATION

Create:

/admin/premium

Admin can see purchase/premium records and activate access.

When Admin confirms a purchase:

Identify user/entitlement.

Select plan.

Verify amount/status where appropriate.

Activate Premium.

Calculate expiration on backend.

Save activation timestamp.

Save expiration timestamp.

Save plan.

Save status.

Make Premium calibration available.

23. PREMIUM ENTITLEMENT

Store appropriate information such as:

user identifier

plan

price

currency

purchase timestamp

payment status

activation timestamp

expiration timestamp

confirmed by Admin

Premium status

Backend determines whether Premium is active.

24. PREMIUM EXPIRATION

Daily:

24 hours.

Weekly:

7 days.

Monthly:

30 days.

Calculate expiration on the backend.

Example:

Activation:

2026-08-30 14:00 UTC

Daily expiration:

2026-08-31 14:00 UTC

Exactly 24 hours.

25. PREMIUM COUNTDOWN

On the Premium calibrator display:

PREMIUM ACCESS

23:59:59 REMAINING

Countdown must be based on backend expiration timestamp.

It must remain correct after:

refresh

browser close

reopening

changing tabs

restarting phone

Never restart the timer.

26. SERVER-SIDE PREMIUM VALIDATION

Every protected Premium calibration request must verify:

current server time < expiration timestamp

OR:

Admin is authenticated and authorized.

If expired:

→ reject Premium operation.

Do NOT trust:

frontend countdown

localStorage

sessionStorage

device clock

URL parameters

frontend Premium flags

27. EXPIRATION UX

When Premium expires:

PREMIUM ACCESS EXPIRED

Your Premium access has ended.

Button:

RENEW PREMIUM

The backend must simultaneously block protected Premium functionality.

28. PREMIUM CALIBRATOR

Once Premium is active, display:

DEVICE CALIBRATION

Input:

ENTER YOUR PHONE MODEL

Example placeholder:

OPPO A6

Button:

CALIBRATE

The user can optionally select:

PLAY STYLE

BALANCED

RUSHER

DRAG HEADSHOT

ONE TAP

PVP

LONG RANGE

Default:

BALANCED

29. CALIBRATION ANIMATION

When CALIBRATE is clicked, transform the input area into the calibration machine.

Do NOT display a generic spinner at the bottom of the page.

Animation sequence:

SCANNING DEVICE ↓ IDENTIFYING HARDWARE ↓ ANALYZING PERFORMANCE ↓ CALIBRATING AIM RESPONSE ↓ OPTIMIZING SENSITIVITY ↓ GENERATING RESULT

The animation should remain directly over the original input/result area.

When complete:

CALIBRATION MACHINE ↓ TRANSFORMS INTO ↓ SENSITIVITY RESULT

30. REAL DEVICE ANALYSIS

When a user enters:

OPPO A6

the backend must actually process the device request.

Flow:

USER ↓ BACKEND ↓ DEVICE NAME NORMALIZATION ↓ MOBILE DEVICE API ↓ ACTUAL DEVICE DATA ↓ NORMALIZATION ↓ PERFORMANCE ANALYSIS ↓ CALIBRATION ENGINE ↓ RESULT

Do NOT generate a result from the device name alone.

31. MOBILE DEVICE API

Create:

/admin/mobile-api

Admin can configure:

API URL

API Key

Connection Status

Last Successful Request

Last Error

Response Time where available

Buttons:

TEST CONNECTION SAVE CONFIGURATION

Do NOT invent an API endpoint.

When actual API documentation is provided, inspect it and implement:

correct HTTP method

endpoint

authentication

headers

parameters

request body

response format

error handling

rate limits

Use the actual API specification.

32. MOBILE API SECURITY

API credentials must remain server-side.

Never expose API keys through:

React

frontend JavaScript

localStorage

sessionStorage

HTML

browser network payloads where avoidable

public source code

Correct architecture:

USER ↓ DRAG X BACKEND ↓ MOBILE API ↓ DRAG X BACKEND ↓ CALIBRATION ENGINE ↓ USER

33. DEVICE NORMALIZATION

Create a backend normalization layer.

External API:

raw device data

↓

NORMALIZATION

↓

standard internal structure:

brand

model

RAM

chipset

CPU

GPU

resolution

refresh rate

Android/iOS version

touch sampling

generation

performance characteristics

Only populate fields actually supported by the data source.

34. UNKNOWN DEVICE

If the exact device is unavailable:

Try:

normalized search

alternate device-name formatting

closest verified match

Admin-uploaded device data

intelligent hardware estimation

Do NOT reject the user unnecessarily.

Clearly mark estimated results:

ESTIMATED CALIBRATION

Never fabricate exact hardware specifications.

35. CALIBRATION ENGINE

The engine must be deterministic and hardware-aware.

Inputs can include:

RAM

chipset

CPU

GPU

refresh rate

display characteristics

touch sampling

performance class

device generation

play style

calibration profile

Do NOT generate random sensitivity values.

Do NOT return identical sensitivity for every device.

Meaningful hardware differences should produce meaningful differences.

36. PERFORMANCE CLASS

Calculate an internal performance classification.

Possible values:

ENTRY LOW MID HIGH FLAGSHIP

Do not classify devices based only on RAM.

Use the available hardware profile.

37. SENSITIVITY PROFILES

Provide:

RANK

Optimized for:

consistency

controlled aim

medium/long-range fights

PVP

Optimized for:

aggressive movement

close-range combat

fast aim response

DRAG HEADSHOT

Optimized for:

controlled upward drag

responsive close-range aiming

Do not intentionally make Free/Premium results bad.

All Premium results should be useful.

38. SENSITIVITY RESULT

Display:

DEVICE PERFORMANCE CLASS CALIBRATION CONFIDENCE PROFILE PLAY STYLE

Sensitivity:

GENERAL RED DOT 2X SCOPE 4X SCOPE SNIPER FREE LOOK

Also display:

FPS RECOMMENDATION

AIM PRECISION

Provide:

COPY SETTINGS REFINE CALIBRATION RECALIBRATE

39. FREE FIRE FPS RECOMMENDATION

Display:

NORMAL FPS ENHANCED FPS HIGH FPS

Where supported by the device, recommend:

HIGH FPS

Also display:

EXPERIMENTAL FRAME RATE BOOST

Explain that this should only be enabled where supported.

Do not claim that DRAG X can directly modify Free Fire's internal settings unless an actual supported mechanism exists.

40. CALIBRATION CONFIDENCE

Calculate confidence based on verified information.

Complete verified device profile:

HIGH confidence.

Partial profile:

MEDIUM confidence.

Estimated device:

LOWER confidence.

Never display fake 100% confidence.

41. WHY THIS CALIBRATION

Show a short explanation of the factors that influenced the result.

Example:

WHY THIS CALIBRATION?

✓ 120 Hz refresh rate detected ✓ High-performance chipset detected ✓ 8 GB RAM detected ✓ PVP profile selected ✓ Drag Headshot optimization enabled

Only show information actually available.

42. REFINE CALIBRATION

Allow the user to provide feedback:

TOO LOW GOOD TOO HIGH

Then:

REFINE CALIBRATION

Controlled deterministic adjustments may be applied.

Do not randomly modify settings.

43. USER FEEDBACK

After calibration:

HOW DOES YOUR AIM FEEL?

Options:

TOO LOW GOOD TOO HIGH

And:

HEADSHOT PERFORMANCE

WORSE SAME BETTER

Optional:

TELL US WHAT TO IMPROVE

Store feedback in the backend.

Do not claim that the algorithm learns automatically unless a real learning system has been implemented.

44. ADMIN ANALYTICS

Admin Overview should show REAL database statistics.

Possible cards:

TOTAL CALIBRATIONS TODAY'S CALIBRATIONS UNIQUE DEVICES ACTIVE PREMIUM EXPIRING SOON EXPIRED PREMIUM API SUCCESS RATE API FAILURE RATE UNKNOWN DEVICES FEEDBACK RESPONSES

If there is no data:

NO DATA YET

Never create fake numbers.

45. ADMIN DEVICE DATA

Admin page:

DEVICE DATA

Provide:

device searches

successful API matches

unknown devices

uploaded device data

normalized hardware profiles

data source

calibration count

Admin should be able to search a device and inspect the actual normalized data.

46. ADMIN CALIBRATION TEST

Create:

TEST CALIBRATION

Admin enters a device model.

The SAME calibration engine used by normal Premium users must execute.

Do NOT create a fake Admin-only calibration algorithm.

Admin bypasses payment because of Admin authorization, not because of a separate fake flow.

47. ADMIN FILE UPLOAD

Allow Admin to upload supported device/calibration data.

Possible formats:

CSV JSON TXT XLSX XML PPTX

Where technically appropriate.

Flow:

UPLOAD ↓ VALIDATE ↓ PARSE ↓ NORMALIZE ↓ STORE ↓ CALIBRATION ENGINE

Uploaded device information must actually be usable by the calibration engine.

If parsing fails:

PROCESSING FAILED

with a useful explanation.

Do not silently accept unusable files.

48. DEVICE DATA SOURCE

Track where device information came from:

API UPLOADED DATA PREVIOUSLY VERIFIED DATA ESTIMATED

Do not claim estimated data is API-verified.

49. ADMIN PAGES

Create a professional Admin control center.

Pages:

OVERVIEW CALIBRATION DEVICE DATA MOBILE API PREMIUM PAYMENTS FILES SETTINGS ADMIN ACCOUNT

Do not add unnecessary community features.

50. ADMIN DESIGN

Admin theme:

BLACK DARK GREY NEON RED

NO BLUE.

Use:

dark panels

red data visualization

subtle glow

futuristic cards

polished transitions

Matrix-style falling red code

The Admin interface should feel like a professional control center/fintech dashboard.

51. ADMIN MATRIX

Admin Matrix animation:

BLACK + NEON RED

Use many independent falling streams.

User Matrix:

BLACK + NEON GREEN

Do not mix the themes.

52. ADMIN NAVIGATION

Responsive navigation for:

Desktop Tablet Mobile

Sidebar/menu should:

animate smoothly

collapse appropriately

show active page

not obstruct content

work correctly on small screens

53. ADMIN PREMIUM MANAGEMENT

Admin can view:

ACTIVE EXPIRING SOON EXPIRED

For each entitlement where appropriate:

plan

amount

currency

activation time

expiration time

status

confirmation status

Admin can:

ACTIVATE EXTEND REVOKE

where appropriate.

All important changes should be logged.

54. PREMIUM AUDIT LOG

Record important Admin actions:

Premium activated

Premium revoked

Premium extended

Payment settings changed

Mobile API settings changed

File uploaded

Calibration configuration changed

Store:

action

timestamp

Admin identifier

affected record

Never store sensitive credentials in logs.

55. PAYMENT RECORDS

Store appropriate purchase information:

user identifier

plan

amount

currency

purchase timestamp

payment status

confirmation timestamp

confirming Admin

activation timestamp

expiration timestamp

Do not claim payment was completed until Admin actually confirms it.

56. PAYMENT PREVIEW

Admin Payments page should contain:

PAYMENT PLANS CURRENCY WHATSAPP PURCHASE PAYMENT INSTRUCTIONS PREVIEW

Preview must update as Admin edits values.

SAVE CHANGES persists them.

57. FUTURE PAYMENT PROVIDER

Architect the system so WhatsApp can later be replaced or supplemented by a real payment provider.

Current:

PLAN ↓ WHATSAPP

Future:

PLAN ↓ PAYMENT PROVIDER ↓ CHECKOUT ↓ PAYMENT CONFIRMATION ↓ WEBHOOK ↓ PREMIUM ACTIVATION

Do not design the database in a way that prevents this future integration.

58. RESULT HISTORY

Where appropriate, store calibration history.

Information may include:

device

profile

play style

result

timestamp

engine version

confidence

feedback

Do not collect unnecessary personal information.

59. CALIBRATION ENGINE VERSIONING

Every result should identify the engine version.

Example:

ENGINE v1.0

When the algorithm changes:

ENGINE v1.1

Admin can see which version produced a result.

60. API CACHE

Where appropriate, cache successful device lookups.

Purpose:

reduce API cost

improve speed

reduce duplicate requests

improve reliability

Use a freshness policy.

Do not present stale information as a newly retrieved API response.

61. RATE LIMITING

Protect:

calibration endpoint

device lookup endpoint

Mobile API requests

authentication endpoints

Admin APIs

Implement appropriate rate limiting and validation.

Do not allow a user to repeatedly trigger expensive external API calls.

62. ERROR HANDLING

Mobile API failure:

→ safe fallback.

Database failure:

→ safe error.

File parsing failure:

→ Admin error.

Calibration failure:

→ retry option.

Premium verification failure:

→ NEVER accidentally grant Premium.

Never expose:

stack traces

private API credentials

internal database details

sensitive server information

63. PERFORMANCE

The website must remain fast.

Optimize:

Matrix animation

API calls

database queries

calibration calculations

file processing

frontend rendering

On low-end mobile devices, reduce visual workload intelligently without destroying the DRAG X visual identity.

64. RESPONSIVE DESIGN

Fully support:

Android iPhone Tablet Desktop

The core calibration experience must be comfortable on small screens.

65. BRANDING

Use the supplied DRAG X logo asset.

Do not place an unwanted solid rectangular background behind a transparent logo.

Brand throughout the interface:

DRAG X

PRECISION SENSITIVITY CALIBRATION

66. NO FALSE CLAIMS

Do not promise:

guaranteed headshots

guaranteed one-taps

perfect sensitivity

guaranteed FPS increases

guaranteed gaming performance

Use credible wording:

DEVICE-OPTIMIZED CALIBRATION

HARDWARE-AWARE SENSITIVITY

PERSONALIZED AIM CONFIGURATION

67. NO FAKE FUNCTIONALITY

Absolutely do not create:

fake device API responses

fake hardware specifications

fake API connection status

fake analytics

fake calibration results

fake payment confirmations

fake Premium activation

fake expiration

fake testimonials

fake reviews

fake Admin accounts

If something cannot yet be connected because required API documentation or credentials are missing, clearly identify the missing dependency.

Do not simulate success.

68. ADMIN SETTINGS

Create:

/admin/settings

Allow appropriate configuration such as:

site name

tagline

supported currencies

calibration engine version

system configuration

maintenance mode where appropriate

Do not expose sensitive infrastructure configuration unnecessarily.

69. ADMIN ACCOUNT SETTINGS

Create:

/admin/account

Allow the authenticated Admin to:

view account

change password

update appropriate profile information

logout

Password changes must be processed securely server-side.

70. DATABASE REQUIREMENTS

Use a persistent production database for:

Admin accounts

authentication/session information where applicable

Premium entitlements

payment records

calibration requests

device data

uploaded/processed device information

feedback

payment settings

Mobile API configuration metadata

audit logs

Do NOT depend on in-memory storage for persistent information.

71. ENVIRONMENT VARIABLES

Use secure environment variables for private configuration.

Possible variables:

DATABASE_URL MOBILE_API_URL MOBILE_API_KEY SESSION_SECRET

Use the names appropriate to the final architecture.

Never hard-code credentials.

72. PRODUCTION DEPLOYMENT

Prepare the application for production.

Ensure:

frontend builds

backend works

database works

Admin authentication persists

Premium entitlement persists

payment settings persist

Mobile API works

file uploads work

processed data reaches the calibration engine

API credentials remain private

production environment variables work

protected endpoints work

expiration enforcement works

Prepare for Vercel deployment where compatible with the architecture.

If the backend requires a separate deployment architecture, configure the project appropriately rather than pretending everything is serverless-compatible.

73. FINAL SECURITY TEST

Test:

Normal user opens website.

Normal user cannot access protected Premium calibration without active Premium.

Normal user cannot access Admin dashboard.

Normal user cannot call Admin APIs successfully.

Admin creates account.

Admin account is stored in database.

Refresh page.

Admin account still exists.

Logout.

Login again.

Admin dashboard works.

Restart application.

Admin account still exists.

Admin API credentials remain private.

Admin bypasses Premium payment correctly.

Normal user cannot imitate Admin authorization.

74. FINAL PREMIUM TEST

Test:

Admin configures Daily price.

Admin configures Weekly price.

Admin configures Monthly price.

Admin configures currency.

Admin configures WhatsApp destination.

Admin saves.

User sees current values.

User clicks BUY.

Correct plan appears in WhatsApp message.

Admin confirms purchase.

Premium activates.

Backend creates expiration.

Countdown starts.

Refresh page.

Countdown remains accurate.

Close browser.

Reopen.

Countdown remains accurate.

Expire entitlement.

Backend rejects Premium calibration.

UI displays Premium expired.

User can renew.

75. FINAL CALIBRATION TEST

Test:

Admin enters device.

Backend performs actual lookup.

API response is processed.

Device profile is normalized.

Performance class is calculated.

Calibration engine receives the hardware profile.

Sensitivity is generated.

Result is deterministic.

Repeating the same calibration produces the same result under the same configuration.

Different hardware produces meaningful differences.

Unknown devices receive clearly labeled estimated calibration.

Feedback is stored.

Refinement works deterministically.

Premium entitlement is checked before protected calibration.

76. MOST IMPORTANT PRODUCT RULE

DRAG X IS NOT A BASIC + PREMIUM WEBSITE.

DRAG X IS A PREMIUM SENSITIVITY CALIBRATION PLATFORM.

NORMAL USERS:

LANDING ↓ PREMIUM PLANS ↓ PURCHASE ↓ ADMIN CONFIRMATION ↓ PREMIUM ACCESS ↓ DEVICE CALIBRATION ↓ SENSITIVITY RESULT

ADMIN:

ADMIN LOGIN ↓ ADMIN DASHBOARD ↓ FULL SYSTEM ACCESS ↓ NO PREMIUM PURCHASE REQUIRED

77. FINAL QUALITY STANDARD

Do not mark the project complete because the UI looks finished.

The actual product must work.

The most important components are:

REAL DEVICE DATA + REAL HARDWARE ANALYSIS + REAL CALIBRATION ENGINE + REAL PREMIUM ENTITLEMENT + REAL ADMIN AUTHENTICATION + REAL DATABASE PERSISTENCE + REAL PAYMENT CONFIGURATION + REAL SERVER-SIDE SECURITY

The visual design should make DRAG X feel futuristic.

The backend should make DRAG X genuinely useful.

The Admin system should allow the owner to operate and improve the entire platform without editing source code for ordinary configuration changes.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/53e6e3a8-56cd-49d2-8563-c6ce085ab730).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


<!-- NEXUS deployment sync: 2026-09-18 -->


Build verification diagnostic marker.
