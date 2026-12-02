# Tally submissions

One file per submission to the form on magpie.cool/submit, saved by `scripts/submissions.ts`
(`.github/workflows/submissions.yml`). No email addresses are ever saved here: the repo is public.

**What happens to a submission**

1. **Saved** with `"status": "new"` (every 2 hours).
2. **Checked by the scout** the next morning (`docs/scout.md`, step 0b) on the organiser's own page, against Magpie's
   rules. It becomes `added` or `already-listed` (with `listing_id`), or `needs-irina` (with `note` and
   `suggested_reply`) when it doesn't fit: not an opportunity, fees unclear, pay-to-exhibit or commercial, closed,
   no official page, or any doubt.
3. **Thanked**: once the listing is live, the submitter gets Irina's thank-you from hello@magpie.cool (`thanked_at`).
4. **Irina is emailed** only when something was added: what was added and thanked, plus anything flagged since the
   last email (`irina_told_at`).

Submissions sent before 2 December 2026 (evening) were handled by hand and aren't fetched.

**Setup (once)**, in GitHub → the repo → Settings → Secrets and variables → Actions → New repository secret:

- `TALLY_API_KEY`: from Tally → Settings → API keys → Create API key.
- `NOTIFY_EMAIL`: the address that gets the "added" emails (your Gmail).

`BREVO_API_KEY` is already there. Then run **Submissions** once from the Actions tab.

To handle one by hand instead, set its `status` yourself (e.g. `needs-irina` → `added` with a `listing_id` after
adding the listing): the thank-you goes out on the next run.
