# 31 Signatures

An exchange semester can take seven sheets of paper, eighteen offices and 31 signature lines. In the packet this app is based on, almost everyone signed within two days, and one paper took a month.

31 Signatures helps a student find mistakes before an office does, bring the right sheets to each person, and see where the time goes.

![The route on day 12: one extract has been missing for 11 days](docs/route.png)

## Try it

Open **[thirty-one-signatures.amplify.app](https://thirty-one-signatures.amplify.app)** and press **Try the example**. You will meet an invented student on day 12. No account is needed, and nothing you change in the example is saved or sent.

## What it does

- **Check packet** compares dates and credits across the sheets, and checks that enough courses are taken for transfer. The real packet was sent back for exactly these mistakes.
- **Collect signatures** groups the lines by person, so one visit covers every sheet that person signs. It knows which signatures must come first, which sheet is at another office, and when it is better to wait.
- **Stuck papers** get a polite reminder text. Extracts that depend on a meeting are listed first, because one of them took the month.
- **Shared return reasons** show why other students were sent back from the same office.
- **Summary** shows where the time went, by office, with no names.

![The packet check names three contradictions](docs/check.png)

The interface is in English, Kazakh and Russian. Most Kazakh office names are copied from the real form.

The route comes from one real master's exchange packet at a university in Kazakhstan. Other universities may differ.

## What leaves the browser

| Data | Where it goes |
|---|---|
| Dates, credits, visits, signatures | Browser storage only |
| A return report | Three fixed codes: office, sheet, reason |

There is no free text field, so a report cannot name a person. The table has row level security on, with no grants and no policies. Visitors can call two database functions: `report_return`, which checks the codes and has an hourly limit, and `return_counts`, which returns totals. Sign-up is switched off, because the app has no accounts.

If the backend is unavailable, everything except the shared totals keeps working.

## Run it locally

You need Node 24 or newer, Docker, and an AWS CLI version that has the `amplifygen3` commands.

```
npm install
aws amplifygen3 local run
```

`local run` starts the database, applies the migrations and opens the dev server. In a second terminal:

```
npm test                    # route, planning, packet check, translations
node scripts/check-db.mjs   # what a visitor can and cannot do in the database
```

The second script adds one test report to the local database and tells you how to remove it.

## Where things are

| Path | What it holds |
|---|---|
| `src/data/route.ts` | The procedure: offices, sheets, signatures, order, return reasons |
| `src/lib/plan.ts` | Who to visit now, who to wait for, what a stuck paper blocks |
| `src/lib/check.ts` | The packet check |
| `src/i18n.ts` | All interface texts in three languages |
| `migrations/` | The database schema and its access rules |

To describe another procedure, start with `src/data/route.ts`. If you add a new code there, add it to the table's checks in a new migration too; a test fails if you forget.

## How it was built

React and Vite on AWS Amplify, with its managed Postgres database. It was built with Claude Code and the `aws-amplify` skill from the AWS Agent Toolkit, for the AWS Amplify your Ideas Competition. [How the skill was installed and used](docs/amplify-skill.md) has the terminal output and the places in the code.

MIT licence. The Golos Text font is under the SIL Open Font License.
