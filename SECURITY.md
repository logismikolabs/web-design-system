# Security Policy

## Supported versions

Only the latest release receives security fixes.

| Version | Supported |
| --- | --- |
| 0.1.0 | Yes |
| < 0.1.0 | No |

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Use
[GitHub private vulnerability reporting](https://github.com/logismikolabs/web-design-system/security/advisories/new),
or email logismikolabs@gmail.com if you cannot use GitHub reporting.
You get an acknowledgement, and fixes are coordinated before any
public disclosure.

## Scope notes

`web-design-system` components render in the consumer's page and
shadow DOM; applications decide what content they slot in. Reports
are welcome for issues such as cross-site scripting through component
rendering (including the fetch-and-inject behavior of `ll-include`,
which trusts the URL the application configures), focus trapping or
keyboard escape failures in overlays, and clickjacking-relevant
surprises in form-associated controls.

Out of scope: content your application itself slots into components,
and vulnerabilities in browsers or consumer frameworks.
