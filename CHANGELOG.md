# Changelog

All notable changes to this project. Versions follow [semantic versioning](https://semver.org/).

## [1.1.0] - 2026-11-26

### Added
- Automated tenant-isolation tests (`Tests.gs`), runnable from the spreadsheet menu.
- clasp workflow: local development, `npm run push`, and `npm run release`, which deploys to the existing web app and tags the release.

### Fixed
- Failed logins were only limited per access code, so trying many different codes was never slowed down. They are now also capped across all codes.
- When a company had more than 500 records, the cap was applied before sorting, so it saw the top of the sheet rather than its newest actions.

## [1.0.0] - 2026-07-18

### Added
- First public release: multi-tenant stakeholder portal with hashed access codes, expiring sessions, server-side company filtering, audit logging and 200 synthetic records.
