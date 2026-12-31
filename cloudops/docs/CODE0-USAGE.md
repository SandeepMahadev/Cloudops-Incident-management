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
