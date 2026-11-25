# Fleet Courier Stakeholder Portal

A simple multi-tenant portal where each stakeholder can log in and see only the courier records linked to their own fleet.

> **Data disclaimer:** everything in this repo is fake and was created only for this portfolio project. The company names, courier IDs, tickets, actions, dates, markets and notes are all synthetic. There is no employer data, internal code or confidential information here.

## Try it live

**[Open the live demo](https://script.google.com/macros/s/AKfycbwSK9PBaw3DLnOlor96ypVvqmmHzVU_HGvUqyQGWZerXgIjTzcNsvBUtsu5YAnM0VEsIQ/exec)**

The demo passwords below are public on purpose and only unlock fake data.

| Fictional fleet | Demo password | Records |
|---|---|---:|
| Northstar Logistics | `Northstar-Demo-7K4Q` | 67 |
| Blue Harbor Fleet | `BlueHarbor-Demo-8M2P` | 67 |
| Cedar Route Partners | `CedarRoute-Demo-5R9X` | 66 |

You can also choose a demo account directly from the login page.

## Preview

### Secure stakeholder login

![Stakeholder login](screenshots/portal-login.png)

Each stakeholder uses a fleet-specific access code. The account is read-only and linked to one fictional company on the server.

### Fleet-specific dashboard

![Blue Harbor dashboard](screenshots/blue-harbor-dashboard.png)

The dashboard shows company-scoped records, summary metrics and filters for ticket status, termination outcome and date range.

### Tenant separation

![Northstar dashboard](screenshots/northstar-dashboard.png)

Logging in with a different stakeholder account returns a different set of records and summary metrics. The browser never chooses the company; the company is taken from the authenticated server-side session.

## Why I built it

The idea came from a pretty common operations problem: the data already exists, but every stakeholder needs a different part of it.

Without a shared portal, teams often end up creating separate files, sending manual updates and answering the same status questions again and again.

I wanted to build one simple source of truth with one clear rule:

> If you log in as Fleet A, you only see Fleet A's records.

The browser cannot choose another company or request another fleet's data.

## What it does

- Logs stakeholders in with hashed access codes
- Links each session to one fictional fleet
- Filters records on the server, not just in the browser
- Uses random, expiring session tokens
- Limits failed logins per code and across all codes
- Lets users search and filter by status, date and termination outcome
- Keeps the stakeholder view read-only
- Logs successful logins and record views
- Uses safe text rendering instead of injecting raw HTML

## How the data separation works

```text
demo access code
        |
        v
Apps Script verifies the stored HMAC-SHA-256 hash
        |
        v
the server creates an expiring session token
        |
        v
the session maps to one company_id
        |
        v
CourierActions is filtered by company_id
        |
        v
the user's filters are applied
        |
        v
only that company's rows are returned
```

The browser never sends or selects a `company_id`. That always comes from the authenticated session on the server.

The Google Sheet stays restricted. Users only access the deployed web app. Hidden tabs are there for organisation, not security.

## What this could improve in a real team

A portal like this could help:

- reduce manual stakeholder updates;
- avoid duplicate reporting files;
- give stakeholders a clearer view of case progress;
- cut down on repeated status requests;
- keep different partner organisations properly separated;
- create a better audit trail of who accessed what.

## How I built it

I used Claude and Claude Code agents in Cursor to help me build the project faster.

I came up with the business problem, the user flow, the data structure, the access rules and the testing criteria. I then used AI to help with implementation, debugging, testing and documentation.

The AI helped me move faster, but I still made the decisions, reviewed the code and tested the final workflow myself.

## Synthetic data

Running `setupPortal_` creates 200 fake courier-action records:

- 67 for Northstar Logistics
- 67 for Blue Harbor Fleet
- 66 for Cedar Route Partners
- a mix of tickets, actions, statuses, dates, markets and termination outcomes

The dataset contains no real names, phone numbers, email addresses, home addresses, payment details or personal data.

## Repository structure

| File | What it does |
|---|---|
| `Code.gs` | Authentication, sessions, tenant filtering, setup and audit logging |
| `Tests.gs` | Automated tenant-isolation tests, run inside Apps Script |
| `Index.html` | Login page and stakeholder dashboard |
| `appsscript.json` | Apps Script runtime settings and OAuth scopes |
| `SECURITY_TESTS.md` | Tenant-isolation test plan, automated and manual |
| `CHANGELOG.md` | What changed in each release |
| `scripts/release.js` | Pushes, deploys and tags a release |
| `.clasp.json.example` | Template for linking your local copy to an Apps Script project |

## How I work on it

I edit the code locally, keep it in Git, and use [clasp](https://github.com/google/clasp) to push it to Apps Script. Nothing is edited directly in the browser editor.

```text
edit locally -> commit -> npm run push -> run tests in Apps Script -> npm run release -> git push --tags
```

`npm run release` refuses to run with uncommitted changes, updates the existing web-app deployment (so the demo link never changes), and tags the commit with the version from `package.json`. Each release is listed in [CHANGELOG.md](CHANGELOG.md) and on the GitHub Releases page.

The live demo is the only environment. In a real team I would add a separate test deployment and promote releases from test to production.

## Run your own copy

You need Node.js and a Google account.

1. Create a Google Sheet and keep it restricted. Open **Extensions → Apps Script** and copy the script ID from **Project Settings**.
2. Clone this repo and install clasp:
   ```bash
   git clone https://github.com/gaslanidis17/automated-operations-portal.git
   cd automated-operations-portal
   npm install
   npx clasp login
   ```
3. Turn on the Apps Script API at <https://script.google.com/home/usersettings>.
4. Copy `.clasp.json.example` to `.clasp.json` and paste in your script ID.
5. Push the code: `npm run push`.
6. Reload the Sheet, then run **Stakeholder Portal → Initialize prototype** and approve the permissions.
7. Run **Stakeholder Portal → Run tenant-isolation tests**. All tests should pass.
8. In Apps Script, deploy as a web app running as the owner, then put your deployment ID in `package.json` under `config.deploymentId` so `npm run release` updates it.

The setup is idempotent. It creates missing tabs and only adds data to empty ones. If it finds an existing tab with unexpected headers, it stops instead of overwriting anything.

It creates four tabs:

- `CourierActions` — fake ticket and action records
- `CompanyDirectory` — fictional company IDs and names
- `Stakeholders` — fleet mappings and access-code hashes
- `AuditLog` — login and record-view events

## How I would connect it in production

In a real setup, I would not maintain this data manually in a Sheet.

The cleaner approach would be to keep Jira, monday.com or another ticket platform as the source of truth and sync only the fields stakeholders are allowed to see.

```text
Jira / monday.com / ticket platform
                |
                v
API, webhook or scheduled automation
                |
                v
validation, field mapping and deduplication
                |
                v
stakeholder-facing data layer
```

The sync should use stable ticket IDs and upserts, so rerunning it updates existing rows instead of creating duplicates.

This repo does not include a real Jira or monday.com connector. Authentication, mappings, retries, retention and access rules would need to be set up properly for each company.

## Current limitations

- Google Sheets is fine for a lightweight demo, but not for high-volume production use.
- The demo access-code setup is not a replacement for proper enterprise identity management.
- The public portal is read-only.
- Apps Script cannot see the caller's IP address, so failed logins are also capped globally. A flood of bad attempts can lock everyone out for up to 15 minutes. That is acceptable for a demo, not for production.
- There is one environment. A real deployment would have separate test and production deployments.
- A real deployment would need monitoring, credential rotation, access reviews and data-retention rules.
- At larger scale, I would move authentication to a managed identity provider and the data to a proper database or API.
