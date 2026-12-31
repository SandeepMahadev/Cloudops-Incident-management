# Code0 activity log

**Status: template — not yet completed.** This is a suggested plan, not evidence of actual Code0 usage. The assessment requires actual use of Code0 in VS Code.

Install the extension from https://marketplace.visualstudio.com/items?itemName=frigga.code0, open the project, and run the following activities. Keep the prompts, suggestions, your independent checks, outcomes, and relevant commit IDs. Avoid sharing credentials with AI assistants.

| Activity | Suggested prompt | Independent verification |
|---|---|---|
| 1. Architecture review | Explain the request flow from IncidentDetail through Express to Mongoose, including validation and authorization. Point out one maintainability improvement. | Trace actual functions in the files, verify route/middleware order, implement an improvement you understand. |
| 2. API development | Review backend/src/controllers/incidents.js and help add or improve validation for one edge case. | Reproduce the invalid request in Postman, verify 400/403/409, add a test. |
| 3. Database & role security | Explain the unique partial monitor index and how duplicate active incidents and forbidden assignments are prevented. Suggest a test. | Create a failed monitor in the integration test, verify count and recovery; verify developer receives 403 on assignment. |
| 4. Frontend debugging / enhancement | Inspect the incident list and suggest an accessible loading, error or no-results improvement. | Run the UI, throttle requests if available, test desktop and mobile, verify improvement. |
| 5. Testing & refactoring | Review the unit/integration tests and identify a missing meaningful branch. Help write that test. | Execute npm test and the database test. Explain the assertion and why it matters. |

## Record actual activities (repeat this section 3–5 times)

- Date and activity:
- Exact prompt used with Code0:
- Files inspected/changed:
- Code0 suggestion or output (summarize):
- What I independently checked and how:
- Changes I accepted, rejected or revised:
- Final outcome and evidence (test result, screenshot or commit):
- What I can explain in an interview:

After completing these real activities, replace the AI-development placeholder in README.md with a concise summary. Include this log in the repository, but do not invent prompts, outcomes, or Code0 usage.


# AI-Assisted Development Using CodeZero

## Project: CloudOps – Incident Management and API Health Monitoring System

Developer: Sandeep H M

## Activity 1: Backend API Validation and Hardening

- Used CodeZero to review Express.js API validation and error handling.
- Reviewed and approved the proposed development plan.
- CodeZero modified six backend source and test files.
- Independently reviewed the Git changes, executed automated tests and verified the frontend build.
- Merged the verified changes into the main branch after correcting the failing test.

## Activity 2: Testing and Debugging

- Investigated a failing JSON request validation test with CodeZero assistance.
- The actual API error message differed from the expected test response.
- CodeZero was used to investigate the issue, but I manually corrected the Supertest request to send a JSON array explicitly.
- Executed the automated tests again, including the live MongoDB integration test.
- Final result: 11 passed, 0 failed and 0 skipped.

## Independent Verification

- Verified the React frontend and Express backend locally.
- Connected the application to MongoDB.
- Successfully completed manual application testing.
- Verified API health monitoring, incident management and dashboard functionality.
- Reviewed and pushed changes through GitHub.


## Activity 3: MongoDB Schema and Index Review

### Objective
Review database architecture, schema relationships, validation rules and duplicate incident prevention.

### CodeZero Usage
Used CodeZero to analyze the User, Incident and Monitor Mongoose schemas.

### Key Findings
- User email and monitor ID have unique indexes.
- Incidents reference users through MongoDB ObjectIds.
- A unique partial index prevents duplicate active monitoring incidents.
- Optimistic concurrency helps prevent conflicting incident updates.
- Schema validation and controller validation work together to maintain data integrity.

### Suggested Improvements
- Maintain consistency between incident status and active fields.
- Add constraints to monitor response measurements.
- Evaluate database query patterns before introducing additional indexes.

### Outcome
Improved understanding of the database architecture and duplicate prevention mechanism. No source files were modified.

## Activity 4: Automated Test Coverage Improvement

### Objective
Identify missing test coverage for API health monitoring.

### CodeZero Usage
Used CodeZero to review the existing automated tests and identify an uncovered edge case involving HTTP redirects.

### Implementation
CodeZero added a regression test in `backend/tests/unit.test.js` to verify that an HTTP 302 redirect is not followed and is classified as an unavailable endpoint.

### Independent Verification
Executed the complete automated test suite with
a live MongoDB connection.

- Total tests: 12
- Passed: 12
- Failed: 0
- Skipped: 0

### Outcome
Successfully improved API monitoring test coverage.
All automated tests passed.