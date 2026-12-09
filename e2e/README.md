# ant.social — E2E tests (Cypress)

Server-rendered Django app, so the E2E suite drives the real pages with Cypress.
Plan, scope and weekly deliverables: [`../docs/e2e/PLAN.md`](../docs/e2e/PLAN.md) (PT-BR).

## Run locally

1. Start the app from the repository root (needs `DEBUG=1`, SQLite is the default DB):

   ```bash
   python -m venv .venv && source .venv/bin/activate   # PowerShell: .venv\Scripts\Activate.ps1
   pip install -r requirements-dev.txt
   export DEBUG=1                                        # PowerShell: $env:DEBUG="1"
   python manage.py migrate
   python manage.py runserver 127.0.0.1:8000
   ```

2. In another terminal:

   ```bash
   cd e2e
   npm install
   npx cypress open        # interactive
   npx cypress run         # headless, all specs
   npm run cy:run:smoke    # smoke only
   ```

Use `CYPRESS_BASE_URL` to point at a different host/port.

## Status

| Spec | Week | State |
|---|---|---|
| `00-smoke.cy.js` | 1 | done (6 tests) |
| `01-auth.cy.js` | 2 | TODO stubs |
| `02-feed.cy.js` | 3 | TODO stubs |
| `03-posts-interactions.cy.js` | 4 | TODO stubs |
| `04-ci-and-regression.cy.js` | 5 | TODO stubs |

`it.skip("TODO ...")` tests show as *pending* in the run; replace them with real tests as you go.

## Helpers

- `cy.createUser(user)` registers a user over HTTP (no session kept); `buildUser()` creates unique credentials.
- `cy.login(user)` creates a cached logged-in session; `cy.logout()` uses the nav button.
- `cy.createPostViaApi(text)` / `cy.toggleFollowViaApi(username)` set up data as the logged-in user.
- Page objects live in `cypress/support/pages/`.

## CI

`e2e/ci/e2e.yml` ("E2E (Cypress)") starts Django on PostgreSQL 15 (Python 3.12), then runs Cypress headless.
It is a separate workflow from the backend `CI`, so it never hides the backend test signal.

**It is not active yet.** The token used to open this PR had no `workflow` scope, so GitHub refused to
accept a file under `.github/workflows/`. To activate it, either add the file in the GitHub web UI
(Add file > Create new file > `.github/workflows/e2e.yml`, paste the content) or run:

```bash
mkdir -p .github/workflows && cp e2e/ci/e2e.yml .github/workflows/e2e.yml
```

and commit it (with a token that has the `workflow` scope, or via the web UI).
