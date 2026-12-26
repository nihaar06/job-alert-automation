# Job Alert Automation

A scheduled **n8n** workflow that reads company career sites and job boards, filters the listings with fixed rules, asks **Gemini** to judge the few that remain, and emails only new matches.

I built it for my own job search: fresher software, data and ML roles in Hyderabad. It uses AI in one step of a fixed pipeline, so it is an LLM-assisted workflow rather than an autonomous agent.

## How it works

```mermaid
flowchart TD
    A[Schedule, n8n start-up or browser link] --> B[Double-run guard]
    B --> C[Load settings and company list]
    C --> D[Read career sites and job boards]
    D --> E[Read Workday sites slowly, in turns]
    E --> F[Remove fake adverts]
    F --> G[Rule-based filters]
    G -->|jobs left| H[Gemini: eligibility and skill score]
    G -->|none left| J[Build email]
    H --> I[Check the AI answer against the job text]
    I --> J
    J -->|new matches| K[Send email]
    K --> L[Remember sent jobs]
```

1. **Collect.** Reads public job data from Amazon, Eightfold, Oracle, SuccessFactors, Greenhouse, Lever, Ashby, SmartRecruiters and Workday sites, plus Adzuna and JSearch (Google Jobs).
2. **Filter.** Checks location, job title, seniority, years of experience, graduation batch, degree, stated pay, deadline and age of the post.
3. **Score.** Gemini answers two questions for each remaining job: can a fresher apply, and how well do the skills match (0-100)?
4. **Verify.** The quotes and skills Gemini returns are shown only if they appear in the job text.
5. **Email.** Sends new matches, then remembers them.

## Example run

Figures from one run on 26 December 2026:

| Stage | Count |
|---|---|
| Listings read | 4,407 |
| Left after the rules | 27 |
| Emailed | 7 |

## Design decisions

- **Rules before AI.** Rules are free, fast and predictable. Only a small number of jobs reach the LLM, which keeps cost and rate limits low.
- **The AI is not trusted blindly.** It can reject a job for needing experience only when its quote proves it. In an early run it rejected a "0-2 years" job, so this check was added.
- **Jobs are remembered after the email is sent.** If the email fails, the job is not lost.
- **Duplicates.** Company-site jobs are tracked by link. Job-board adverts are also tracked by company, title and text, because boards re-post the same advert under new links.
- **Being polite to sites.** Workday sites are read one at a time with pauses, and the run backs off when a site refuses. Sites take turns between runs.
- **Fake adverts.** Unknown posters offering "backdoor" jobs, asking for fees or giving only a phone number are removed.

## Files

| File | Purpose |
|---|---|
| `workflow.json` | The full workflow, ready to import into n8n |
| `code/` | The JavaScript from each Code step, copied out for easy reading |

## Set it up

You need [n8n](https://docs.n8n.io/), a Gemini API key and an email account with SMTP access. Adzuna, RapidAPI (JSearch) and Google Drive are optional.

1. In n8n, create a new workflow and import `workflow.json`.
2. Create a data table named `job_agent_runs` with two columns: `key` (string) and `startedAt` (number).
3. Open the **Config** step and fill in your email addresses, resume text, target roles, graduation year and minimum pay.
4. To use the job boards, add your Adzuna and RapidAPI keys in **Config**. To skip them, clear those three values.
5. Add your own credentials to **Gemini Model**, **Send Email** and **Send Failure Email**. Put your addresses in **Send Failure Email** too.
6. Optional: to add companies without editing code, connect Google Drive and use an Excel file with the columns `Company`, `Tier`, `ATS`, `Endpoint`, `Search`, `Enabled` and `Aliases`.
7. Run **Manual Test**, then publish the workflow.

Never commit your real keys. n8n saves values typed into **Config** in the exported file.

## Known limits

- It runs only while n8n is running.
- Some career sites, mainly on Workday, often refuse automated requests or go down. In the last checked run, 40 of the 58 main career sites could be read.
- Most adverts do not state pay, so the pay rule can remove only those that do.
- Career sites change, so addresses in the company list need checking from time to time.

## Built with

n8n, JavaScript, Gemini API and REST APIs, with AI-assisted coding.
