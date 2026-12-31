# CloudOps | Incident management and API health monitoring

CloudOps is a small MERN application for developer teams to report technical incidents, prioritize and assign them, track resolution, and automatically create incidents when approved service endpoints become unavailable.

## Problem and workflow

When an API fails or a database becomes unavailable, separate messages make ownership and resolution difficult. CloudOps centralizes incidents and provides a simple status lifecycle:
**Open → In Progress → Resolved → Closed**. Resolved and closed incidents may be reopened.

1. Register or sign in as a developer.
2. Report an incident with a description, category and priority.
3. An administrator assigns the incident to a team member.
4. The reporter, assignee or administrator updates the status and details.
5. Review the activity history, dashboard, or export matching incidents to CSV.
6. A configured health check automatically creates a critical incident when a service fails and resolves that active incident after recovery.

## Features and roles

| Feature | Developer | Administrator |
| --- | --- | --- |
| View incidents, dashboard and monitors | Yes | Yes |
| Report incidents and export filtered results | Yes | Yes |
| Edit incidents | Own or assigned | All |
| Assign incidents and delete incidents | No | Yes |
| Initiate a manual health check | No | Yes |
| Automatic monitoring | Server scheduler | Server scheduler |

Registration always creates a developer account. Administrator accounts are created only through the seed script using environment variables. On the server, authorization is enforced on every protected action, not just by hiding UI controls.

- JWT authentication; bcrypt password hashing
- Incident CRUD with search, filters, sorting and 10-item pagination
- Analytics by status, priority, category and average resolution time
- Activity trail and protected CSV download (first 1,000 matching records)
- Background and manual checks for up to ten operator-configured endpoints
- One active automatic incident per monitored endpoint; auto-resolution on recovery
- Responsive React interface, validation and JSON error responses
- Automated tests and reproducible setup

## Technologies

React, Vite, React Router, Lucide, CSS, Node.js, Express.js, MongoDB, Mongoose, JSON Web Tokens, bcryptjs, Helmet, CORS, Node test runner, Supertest, npm workspaces.

## Architecture

```mermaid
flowchart TD
  U[Developer or administrator] --> R[React UI]
  R -->|REST JSON and bearer JWT| E[Express app]
  E --> A[Authentication and authorization middleware]
  A --> C[Incident and authentication controllers]
  C --> M[Mongoose models]
  E --> S[Monitoring service]
  S -->|HTTP checks with timeout| H[Operator-configured endpoints]
  S --> M
  M --> DB[(MongoDB)]
```

```text
cloudops/
├── backend/
│   ├── src/
│   │   ├── config/        # environment configuration
│   │   ├── controllers/   # business logic and API operations
│   │   ├── middleware/    # authentication / authorization
│   │   ├── models/        # MongoDB schemas / indexes
│   │   ├── services/      # periodic service checks
│   │   ├── utils/         # shared validation / errors
│   │   ├── app.js         # Express routes and error handling
│   │   ├── server.js      # startup and shutdown
│   │   └── seed.js        # explicit admin/demo initialization
│   ├── tests/
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/   # layout and reusable UI
│   │   ├── lib/          # API and auth context
│   │   ├── pages/
│   │   ├── main.jsx
│   │   └── styles.css
│   └── .env.example
├── docs/                # testing, Code0 usage and submission guide
├── screenshots/         # add your real screenshots here
├── package.json
└── package-lock.json
```

### Data models

- **User:** name, unique email, passwordHash (not selected by default), role and timestamps.
- **Incident:** title, description, priority, category, status, reporter/assignee references, activity array, resolvedAt, active flag and optional monitorId. A unique partial index prevents duplicate active monitored incidents.
- **Monitor:** unique monitor ID, service name, latest status, latency, HTTP status code and check time.

### API reference

All routes except health, login and registration require a bearer JWT. The API prefix is `/api`.

| Method | Path | Description |
| --- | --- | --- |
| GET | /health | Database-aware health |
| POST | /auth/register | Register a developer |
| POST | /auth/login | Obtain JWT |
| GET | /auth/me | Current user |
| GET | /users | List accounts (admin) |
| GET | /dashboard | Aggregated metrics and recent incidents |
| GET | /incidents | Search/filter/sort/paginate |
| POST | /incidents | Report an incident |
| GET | /incidents/:id | Incident with history |
| PATCH | /incidents/:id | Update permitted fields |
| DELETE | /incidents/:id | Remove an incident (admin) |
| GET | /incidents/export | Export filtered records |
| GET | /monitors | Latest endpoint checks |
| POST | /monitors/check | Run checks now (admin) |

Query parameters: `search`, `priority`, `status`, `category`, `sort` (newest, oldest, updated), `page`, `limit`. Allowed values are defined in `backend/src/utils/incident.js`.

## Getting started (Windows / VS Code)

### 1. Prerequisites

- Node.js 20.19+ (Node.js 22 LTS recommended), npm, Git and VS Code
- MongoDB Atlas database or MongoDB Community Server running locally
- Code0 VS Code extension: https://marketplace.visualstudio.com/items?itemName=frigga.code0

Open the extracted **cloudops** folder in VS Code. Open Terminal → New Terminal. All commands below are executed in the root folder.

### 2. Install packages

```powershell
npm ci
```

The root uses npm workspaces; it installs frontend and backend dependencies together. If PowerShell blocks npm.ps1, use VS Code's Command Prompt terminal or run `npm.cmd ci`.

### 3. Configure MongoDB and secrets

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit **backend/.env**:

- Local MongoDB: keep `MONGODB_URI=mongodb://127.0.0.1:27017/cloudops` and ensure the MongoDB service is running.
- Atlas: create a database deployment, create a database user, permit your current IP address in network access, then copy the database connection string. Replace the password placeholder with your URL-encoded database password and include the database name `cloudops`. Do not share the URI publicly.
- Set `JWT_SECRET` to the random value printed by the terminal.
- Set your own `ADMIN_EMAIL` and strong, unique `ADMIN_PASSWORD`.
- Keep `CLIENT_ORIGIN=http://localhost:5173` for local development.
- Keep the provided `MONITORS_JSON` for a local API self-check or use your own explicitly authorized endpoint(s).

Do not commit either .env file. The `.gitignore` already excludes them.

### 4. Initialize the administrator

```powershell
npm run seed
```

Optional: to create four clearly labeled sample incidents along with the administrator (only if no incidents exist), use:

```powershell
npm run seed -w backend -- --demo
```

The seed script never resets an existing administrator's password. Use the admin credentials you chose in the .env when signing in. Register a second account using the UI to demonstrate the developer role.

### 5. Start the app

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- API health: http://localhost:5000/api/health

If you prefer separate terminals:
```powershell
npm run dev -w backend
```
```powershell
npm run dev -w frontend
```

Vite proxies /api to the backend. Both processes must be running. Restart the backend after editing its .env. If you change the API port, update the proxy target in frontend/vite.config.js.

### 6. Monitor configuration

The default environment checks the CloudOps API itself every 60 seconds. The monitor starts after Express begins listening. Additional endpoints must be chosen by the server operator, not by untrusted users.

Example value:
```dotenv
MONITORS_JSON=[{"id":"cloudops","name":"CloudOps API","url":"http://127.0.0.1:5000/api/health"}]
```

Use only services you own or have authorization to monitor. This simple implementation intentionally does not accept arbitrary URLs through a public API. Checks use a five-second timeout and do not follow redirects. A non-2xx response or connection failure creates one active incident. If the endpoint returns 2xx later, the active monitored incident is automatically resolved. An in-process guard prevents overlapping cycles.

### 7. Tests and production build

```powershell
npm test
npm run build
```

The unit/API tests can run without a live database. To run the real MongoDB integration test, set an explicit URI for a **test database server**:

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017"
npm test
Remove-Item Env:MONGODB_TEST_URI
```

The integration test creates and drops a unique, randomly named test database. Use a separate test MongoDB instance or appropriately scoped credentials, not production. See [testing](docs/TESTING.md) for manual test cases and expected responses.

A production frontend build is written to frontend/dist. If deploying separately, set VITE_API_URL to the deployed backend URL plus /api, and CLIENT_ORIGIN on the backend to the exact deployed frontend origin. Configure the host to send unknown frontend paths to index.html. Production deployments need HTTPS and protected environment secrets.

## Screenshots and demo

Capture real screenshots after running and testing the application:
1. Login or registration screen
2. Dashboard with your own test incidents
3. Incident list and filter results
4. Incident detail with assignment and history
5. API health page

Save the PNG images under screenshots/ and add them here as Markdown image links. Record a 1–2 minute walkthrough if desired. There are no fabricated screenshots or deployment links in this starter.

## AI development experience — Code0

This project was initially prepared with AI assistance. The Frigga Cloud assessment specifically requires actual Code0 use. Install Code0, complete 3–5 real activities, independently verify each result, and summarize those activities here. Do not present uncompleted examples as completed work.

- [Code0 activity log and suggested prompts](docs/CODE0-USAGE.md)
- [Submission checklist and walkthrough](docs/SUBMISSION.md)

## Known limitations

- Single shared workspace: registered developers can read all incidents. No tenant isolation, invitation workflow or email verification.
- JWTs are valid for eight hours and kept in browser session storage; logout removes the local token. No refresh-token rotation or server-side revocation.
- Operator-only monitor configuration and latest result storage, not a full historical uptime or alerting platform. Monitoring runs in one Node process; a distributed production system needs a dedicated scheduler and concurrency strategy.
- Incident activity is embedded in each document and deleted with the incident. A production system would use a separate durable audit log and soft deletion.
- CSV exports are limited to the newest 1,000 matching incidents. Filtering by text uses literal case-insensitive regex rather than full-text indexes.
- MongoDB-backed integration and browser walkthrough must be completed on a working local/Atlas setup before submission. No live deployment is supplied.

## Next steps before submission

Make your own improvements using Code0, run every major workflow, document the results, add real screenshots, and create the public GitHub repository. Do not commit passwords, tokens or connection strings.
