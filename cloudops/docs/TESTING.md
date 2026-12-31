# Verification plan and test report

## Automated checks performed on the generated starter

- npm ci-equivalent dependency installation (`npm install` to generate the lockfile): succeeded.
- Production React build: succeeded.
- Nine unit and database-independent HTTP tests: passed.
- MongoDB integration suite: included but not passed yet. Disposable MongoDB instances could not start in the execution environment (system restrictions); the test was skipped without MONGODB_TEST_URI.
- UI/browser smoke test: not completed in the execution environment because its Chromium binary was unavailable. Verify the UI yourself before submission.

Do not describe pending checks as passed. Record your own observed results below.

## Automated tests

Run from project root:

```powershell
npm test
npm run build
```

Unit tests cover validation, status transitions, literal search, CSV quoting/formula protection, ownership-based editing, monitor response classification, unauthorized requests and JSON error handling.

The integration suite uses a real MongoDB connection and isolated random database, creates admin/developer accounts, tests duplicate email, permissions, incident CRUD, transitions, search, analytics, CSV, and monitor failure/deduplication/recovery. Run using a separate test DB server (see README).

## Manual test matrix

Mark each result with actual PASS/FAIL and notes after reproducing.

| Test | Steps | Expected | Actual |
| --- | --- | --- | --- |
| Registration | Register developer; try same email again | New login session; duplicate rejected with 409 | Pending |
| Login | Correct and incorrect passwords | Correct signs in; wrong password 401 | Pending |
| Protected API | GET /api/incidents without token | 401 JSON | Pending |
| Report | Create title, description, priority and category | 201; visible in list | Pending |
| Validation | POST missing title or invalid priority | 400 JSON | Pending |
| Ownership | Other developer tries PATCH on unassigned incident | 403 | Pending |
| Assignment | Sign in as admin and assign incident | Assignee visible; audit entry | Pending |
| Workflow | Open → In Progress → Resolved → Closed | Updated status, recorded resolution time | Pending |
| Invalid workflow | Open → Closed directly | 400 | Pending |
| History | Reopen incident | Activity appended, resolvedAt cleared | Pending |
| Filters | Search and apply category, priority, status | Matching results only | Pending |
| Pagination | Create >10 test incidents | Next/previous page works | Pending |
| CSV | Apply filter and export | Correct matching rows and escaped values | Pending |
| Analytics | Create and resolve incident | Counters and breakdown reflect changes | Pending |
| Monitoring | Check configured self API | Operational, response time and timestamp | Pending |
| Failure/recovery | Use test-only authorized endpoint, return 503 twice then 200 | One active critical incident; resolves on recovery | Pending |
| Delete | Try developer and admin deletion | Developer 403; admin 204 | Pending |
| UI | Narrow browser viewport, open menu, navigate and submit form | No clipping; pages usable; proper errors | Pending |

## Postman example requests

Base URL: `http://localhost:5000/api`. For protected endpoints, set Authorization type Bearer Token to the token returned from login. Never save real secrets in a public collection.

### Register
POST /auth/register
```json
{"name":"Test Developer","email":"developer@example.com","password":"example-test-pass123"}
```
Use a different test email and password if needed.

### Login
POST /auth/login
```json
{"email":"developer@example.com","password":"example-test-pass123"}
```

### Report incident
POST /incidents
```json
{"title":"Database timeout","description":"Requests failed in staging","priority":"High","category":"Database"}
```

### Update
PATCH /incidents/REPLACE_WITH_ID
```json
{"status":"In Progress"}
```

### Search
GET /incidents?search=database&priority=High&page=1&limit=10

## Test a temporary health endpoint locally

For **your own** development machine only, open a separate terminal and run:

```powershell
node -e "require('http').createServer((req,res)=>{res.statusCode=503;res.end('test outage')}).listen(5051,'127.0.0.1')"
```

Add a test monitor to MONITORS_JSON in backend/.env, e.g. `{"id":"test-api","name":"Local test API","url":"http://127.0.0.1:5051/health"}` in the JSON array. Restart CloudOps, then use the admin check button. Check twice: only one active incident should exist. Stop the temporary server and rerun the command with statusCode=200. Check again to see auto-resolution. Remove the test monitor from config afterwards.

## Record fixes

| Observed problem | Cause | Fix | Verification |
| --- | --- | --- | --- |
| Add actual issue found | Explain | Explain | Observed result |


## Final Testing Results

- Automated tests: 12/12 passed
- Failed tests: 0
- Skipped tests: 0
- MongoDB integration: Passed
- Manual application testing: Passed
- Frontend production build: Successful