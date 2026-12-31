# Assessment submission checklist

## Before publishing
- [ ] Run app and understand all code paths.
- [ ] Complete 3–5 actual Code0 activities and update README + log.
- [ ] Run real database integration test and manual matrix.
- [ ] Capture real screenshots, add image links in README.
- [ ] Check `.env`, node_modules and dist are ignored.
- [ ] Run npm run build and npm test after your changes.
- [ ] Verify no passwords, API keys, JWTs or database credentials appear in tracked files.
- [ ] Create an empty **public** GitHub repository (without initial README) named cloudops-incident-management.

## Git commands

From the cloudops root in VS Code:

```bash
git init
git add .
git status
git diff --cached --stat
git commit -m "Build CloudOps incident management platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/cloudops-incident-management.git
git push -u origin main
```

Replace YOUR_USERNAME. Inspect the file list before committing. Use additional focused commits for changes made with Code0 and the final tests/docs.

## Demonstration sequence (1–2 minutes)

1. Login as the admin, show dashboard.
2. Register/sign in as developer, create a test incident.
3. Admin assigns the incident and developer changes status.
4. Display history, search and CSV export.
5. Show API health and explain failure/recovery automation.
6. Explain backend validation, role permissions and MongoDB schemas.
7. Show actual passing test results and your Code0 task log.

## Interview preparation

Be ready to explain:
- How React state and effects load API data.
- How JWT verification and roles work; why passwords are hashed.
- Why MongoDB references store user IDs; how indexes support uniqueness.
- What validation exists on client and server; what 400, 401, 403, 404 and 409 mean.
- How priority, role and status transition rules differ.
- How the monitoring service avoids duplicate active incidents and overlapping cycles.
- Why arbitrary public URL configuration is not allowed.
- What you independently verified and what remains a known limitation.
