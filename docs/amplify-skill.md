# How the `aws-amplify` skill was installed and used

This app was built with Claude Code and the `aws-amplify` skill from the AWS Agent Toolkit. This page shows the installation, when the skill was used, and what it changed in the code.

The outputs are copied from the terminal and from the coding agent's session log. Only the home folder is shortened to `~`. Times are in UTC.

## Installed

26 December 2026, 17:21, just before the project was created:

```
$ aws agent-toolkit add-skill --skill-name aws-amplify
  Installed aws-amplify (v3) to Claude Code — ~/.claude/skills.
```

30 December 2026:

```
$ aws agent-toolkit list-installed-skills
{
    "skills": [
        {
            "agent": "Claude Code",
            "name": "aws-amplify",
            "path": "~/.claude/skills\\aws-amplify\\SKILL.md"
        }
    ]
}
```

## Used

All of this happened on 26 December 2026.

| Time | Step | Skill files the agent read |
|---|---|---|
| 17:21 | Read the setup and database guidance, then ran `amplifygen3 local init --type fullstack` | `getting-started`, `backend-start`, `backend-local-setup`, `backend-local-run`, `backend-page-with-login`, `backend-sdk-client`, `backend-auth-policies`, `backend-migrations-create`, `core-routes` |
| 17:26 | Created the first migration. Its file name holds the time: `20261226172602` | |
| 17:54 | Loaded the skill to deploy (`Launching skill: aws-amplify`), then ran `amplifygen3 deploy -e preview` | `deployment-deploy`, `backend-deploy`, `backend-environments` |
| 18:44 | Switched sign-up off, because the app has no accounts | `backend-auth-config` |
| 18:53 | Deployed to production, after six preview deployments and the owner's approval | |

## What it changed in the code

| Skill guidance | Where to see it |
|---|---|
| Put a table's access rules in the same migration as the table | [`20261226172602_return_reports.sql`](../migrations/20261226172602_return_reports.sql) turns on row level security. It gives visitors no access to the table, only to two functions |
| Give such a function an empty `search_path` and grant only what is needed | The same file, `return_counts` and `report_return` |
| Never edit an applied migration, add a new one | [`20261226180030_real_return_reasons.sql`](../migrations/20261226180030_real_return_reasons.sql) adds two return reasons |
| Only the publishable key may reach the browser | [`vite.config.ts`](../vite.config.ts) passes the address and that key. `.secrets/` is in [`.gitignore`](../.gitignore) |
| Write the sign-in settings in `amplify.jsonc` | [`amplify.jsonc`](../amplify.jsonc) switches email sign-up off |
