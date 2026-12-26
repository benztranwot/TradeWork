# Security

## Accounts

| Area          | Protection                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Passwords     | 12 to 128 characters, stored as PBKDF2 hashes with 210,000 iterations                                               |
| Sign-in       | 10 requests per minute per IP address. An unknown email and a wrong password get the same answer                    |
| Sessions      | Signed JWTs that expire after 8 hours. The phone app keeps them in secure storage, the web app per browser tab      |
| Authorization | Clients see only their own jobs and the bids on them. Pros see open jobs, jobs they bid on, and only their own bids |
| Contact data  | Only the client and the hired pro see each other's email address                                                    |
| Overload      | [Limits per user](perf/rate-limits.md) for posting jobs and placing bids                                            |

## Web app

The headers are set in [`staticwebapp.config.json`](../mobile/public/staticwebapp.config.json).

| Header                                      | Effect                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `Content-Security-Policy`                   | Runs only the app's own scripts and connects only to its own site and API |
| `X-Frame-Options`, `frame-ancestors 'none'` | Other sites can't show the app inside a frame                             |
| `Permissions-Policy`                        | Turns off the camera, microphone, location, payment and USB access        |

Two inline scripts are allowed by their SHA-256 hashes. Each CI build runs `mobile/scripts/check-csp.mjs`, which fails if a hash
or the API address no longer matches. Inline styles are allowed because React Native for Web needs them.

## Code and releases

- SQL queries receive user input only as parameters.
- Secrets are stored in GitHub, Render and Azure, not in the repository. Secret scanning blocks pushes that contain known
  types of keys.
- CodeQL scans the code on every pull request and every week. Dependabot reports packages with known vulnerabilities.
- Changes reach `main` only through pull requests with passing checks. The containers don't run as root.

## Known limits

- Email addresses aren't verified, and there is no password reset or two-step sign-in.
- Signing out removes the token from the device. The token itself stays valid until it expires.
- Each API instance counts requests separately, and many accounts together can exceed the limit of a single one.
