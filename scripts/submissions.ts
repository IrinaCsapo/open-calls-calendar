// Submissions from the Tally form on magpie.cool/submit, handled without anyone copying them by hand.
// Run by .github/workflows/submissions.yml (every 2 hours, and straight after the scout pushes):
//
//  1. FETCH: asks Tally for new submissions and saves each one as docs/submissions/<id>.json with status "new".
//     The submitter's email is never saved (the repo is public); it stays in Tally.
//  2. The daily scout (docs/scout.md, step 0b) checks each "new" one on the organiser's page, adds the listing and sets
//     the status: "added" or "already-listed" (with listing_id), or "needs-irina" (with a note and a suggested reply).
//     Anything that doesn't fit Magpie (not an opportunity, unclear fees, pay-to-exhibit…) is never added.
//  3. REPLY: for "added" / "already-listed" ones whose page is live, looks up the submitter's email in Tally and sends
//     Irina's thank-you from hello@magpie.cool. Irina (NOTIFY_EMAIL) gets an email ONLY when one was added: what was
//     added and thanked (with a copy), plus any flagged submissions waiting for her since the last one.
//
//   npx tsx scripts/submissions.ts             fetch, then reply (needs TALLY_API_KEY, BREVO_API_KEY, NOTIFY_EMAIL)
//   npx tsx scripts/submissions.ts --preview   writes email-preview/thank-you.html and submissions-summary.html
//   npx tsx scripts/submissions.ts --dry-run   fetches and prints what it would do, sends and saves nothing
//
// Emails are never printed: the Actions logs are public.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LISTINGS } from '../src/lib/listings';
import { TALLY_FORM_ID } from '../src/lib/site';
import type { Listing } from '../src/types/listing';
import { MUTED, SENDER, SITE, FOOTER, button, card, eyebrow, h1, h2, layout, p, esc } from './email-parts';

const DIR = new URL('../docs/submissions/', import.meta.url);
// Submissions before this were handled by hand, so they're never fetched (no second thank-you)
const SINCE = '2026-12-02T21:00:00Z';
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const now = new Date().toISOString();

export interface Submission {
  id: string;
  submitted_at: string;
  title: string;
  organiser: string;
  link: string;
  answers: Record<string, string>;   // every answer except the submitter's email
  status: 'new' | 'added' | 'already-listed' | 'needs-irina';
  listing_id?: string;
  note?: string;                     // the scout: what it checked, or why it needs Irina
  suggested_reply?: string;          // the scout, for needs-irina: a reply Irina could send
  thanked_at?: string;               // the thank-you was sent
  no_email?: boolean;                // the submitter left no email, so no thank-you
  irina_told_at?: string;            // Irina was told the outcome
}

const mask = (s: string) => s.replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+)/g, '$1***@$2');
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

// ---- Saved submissions ----
const load = (): Submission[] => (existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))) : []);
const save = (s: Submission) => { if (!DRY) { mkdirSync(DIR, { recursive: true }); writeFileSync(new URL(`${s.id}.json`, DIR), JSON.stringify(s, null, 2) + '\n'); } };

// ---- The emails ----
const listingUrl = (id: string) => `${SITE}/listing/${id}`;

export function thankYou(s: Submission, l: Listing) {
  const already = s.status === 'already-listed';
  const subject = already ? `Thank you, ${l.title} is on Magpie` : `It’s live on Magpie: ${l.title}`;
  const html = layout(
    subject,
    'Thank you for sending it to Magpie.',
    `<tr><td class="mp-pad" style="padding:28px 32px 8px">
      ${eyebrow('Thank you', '#d4f7ee', '#0b4f42')}
      ${h1(already ? 'It’s on Magpie' : 'Your call is live')}
      ${p('Hi there,')}
      ${p('I’m Irina, the artist and designer behind <a href="https://magpie.cool" style="color:#1f3456;font-weight:700">Magpie</a>, a free calendar of open calls, prizes, residencies and events for artists, with every fee shown up front.')}
      ${p(already
        ? `Thank you so much for sending us <strong>${esc(l.title)}</strong>. We already had it on the calendar, so artists can find it here:`
        : `Thank you so much for submitting <strong>${esc(l.title)}</strong>. We’ve checked the details on your page, and it’s now live:`)}
      ${card(l, 'thank-you')}
      <p style="margin:4px 0 18px">${button(listingUrl(l.id), 'See it on Magpie')}</p>
      ${l.commercial ? p('Because selected artists pay a fee, it’s listed in our Commercial opportunities section, with the fee shown on the listing so artists know the cost up front.') : ''}
      ${p(l.commercial ? 'If anything needs changing, just reply to this email.' : 'If anything needs changing, just reply to this email. New calls also go out in our Monday email to subscribers.')}
      ${h2('Could you tell me how it went?')}
      ${p('Magpie has only just launched, and feedback from organisers like you shapes what I build next. Just hit reply, even a line or two helps:')}
      <ul style="margin:0 0 16px;padding-left:20px;font:400 16px/1.6 'Inter',Helvetica,Arial,sans-serif;color:#1f3456">
        <li>How did you find submitting your call?</li>
        <li>Was anything unclear or fiddly, on the form or the site?</li>
        <li>Is there anything you’d change or add to make Magpie even better?</li>
      </ul>
      ${p('And you’re always welcome to send future calls and events through <a href="https://magpie.cool/submit" style="color:#1f3456;font-weight:700">magpie.cool/submit</a>.')}
      ${p('Warm wishes,<br>Irina<br><span style="color:' + MUTED + '">Magpie Open Calls · magpie.cool</span>')}
    </td></tr>`,
    FOOTER('You’re getting this because you submitted a call on magpie.cool. It’s a one-off.'),
  );
  return { subject, html };
}

function summary(thanked: { s: Submission; l: Listing; html: string }[], needs: Submission[], silent: Submission[]) {
  const done = thanked.length + silent.length;
  const bits = [`${done} added`, needs.length && `${needs.length} flagged for you`].filter(Boolean);
  const subject = `Magpie submissions: ${bits.join(', ')}`;
  const row = (title: string, text: string) => `<tr><td style="padding:0 0 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e5e2da;border-radius:14px"><tr><td style="padding:14px 16px">
    <div style="font:700 16px/1.35 'Inter',Helvetica,Arial,sans-serif;color:#1f3456">${title}</div>
    <div style="margin-top:4px;font:400 14px/1.5 'Inter',Helvetica,Arial,sans-serif;color:${MUTED}">${text}</div></td></tr></table></td></tr>`;
  const block = (label: string, rows: string) => rows ? `<tr><td class="mp-pad" style="padding:18px 32px 4px">${h2(label)}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table></td></tr>` : '';
  const html = layout(
    subject,
    bits.join(', '),
    `<tr><td class="mp-pad" style="padding:28px 32px 0">${h1('Submissions')}${p('New calls from the Tally form are live on Magpie.')}</td></tr>
    ${block('Added and thanked', thanked.map(({ s, l }) => row(`<a href="${listingUrl(l.id)}" style="color:#1f3456">${esc(l.title)}</a>`, `${esc(s.status === 'already-listed' ? 'Already listed, thanked anyway' : 'Added and thanked')}${s.note ? ` · ${esc(s.note)}` : ''}`)).join(''))}
    ${block('Added, no thank-you sent', silent.map((s) => row(`<a href="${listingUrl(s.listing_id!)}" style="color:#1f3456">${esc(s.title)}</a>`, 'They didn’t leave an email address.')).join(''))}
    ${block('Flagged for you, not added', needs.map((s) => row(esc(s.title), `${esc(s.organiser)} · <a href="${esc(s.link)}" style="color:${MUTED}">their page</a><br><strong>Why:</strong> ${esc(s.note ?? 'The scout couldn’t confirm it.')}${s.suggested_reply ? `<br><strong>Suggested reply:</strong> ${esc(s.suggested_reply)}` : ''}<br>Reply to them from hello@magpie.cool if you like. Their email is in Tally.`)).join(''))}
    ${thanked.length ? `<tr><td class="mp-pad" style="padding:18px 32px 4px">${h2('The thank-you, as sent')}${p('This is the email the first one received.', `font-size:14px;color:${MUTED}`)}<div style="border:1px dashed #c9c4b8;border-radius:14px;padding:6px">${thanked[0].html.replace(/^[\s\S]*?<body[^>]*>|<\/body>[\s\S]*$/g, '')}</div></td></tr>` : ''}`,
    FOOTER('Sent to you by the Magpie submissions robot (scripts/submissions.ts).'),
  );
  return { subject, html };
}

// ---- Samples: --preview writes them to files, --test emails them to NOTIFY_EMAIL (nobody else) ----
function samples() {
  const want = (process.env.TEST_LISTING ?? '').trim();   // any listing id, for a test thank-you about it
  const l = (want && LISTINGS.find((x) => x.id === want)) || LISTINGS.find((x) => x.id.startsWith('delete-tv')) || LISTINGS[0];
  const s: Submission = { id: 'sample', submitted_at: now, title: l.title, organiser: l.organiser, link: l.apply_url, answers: {}, status: 'added', listing_id: l.id, note: want ? 'Test' : 'Checked on FilmFreeway: US$20, nothing if selected.' };
  const t = thankYou(s, l);
  const n: Submission = { ...s, id: 'sample2', title: 'Screen showcase, Athens (January 2027)', organiser: 'A screen network', link: SITE, status: 'needs-irina',
    note: 'Pay-to-exhibit: free to apply, but accepted artists pay a €100 participation fee, and the place is only confirmed once they pay.',
    suggested_reply: 'Thank you for thinking of Magpie! We don’t list calls where selected artists pay to take part, as Magpie is about calls that don’t charge artists to show. If a future edition is free for selected artists, we’d be glad to hear about it.' };
  return { thanks: t, summary: summary([{ s, l, html: t.html }], [n], []) };
}
if (args.includes('--preview')) {
  const x = samples();
  mkdirSync(new URL('../email-preview/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../email-preview/thank-you.html', import.meta.url), x.thanks.html);
  writeFileSync(new URL('../email-preview/submissions-summary.html', import.meta.url), x.summary.html);
  console.log('Wrote email-preview/thank-you.html and email-preview/submissions-summary.html');
  process.exit(0);
}
// --thank: a one-off thank-you about TEST_LISTING to SEND_TO (a call that came by email, not Tally), copy to Irina
if (args.includes('--thank')) {
  const to = (process.env.SEND_TO ?? '').trim();
  const l = LISTINGS.find((x) => x.id === (process.env.TEST_LISTING ?? '').trim());
  if (!isEmail(to) || !l || !process.env.BREVO_API_KEY) { console.error('--thank needs SEND_TO (an email), TEST_LISTING (a listing id) and BREVO_API_KEY.'); process.exit(1); }
  const t = thankYou({ id: 'email', submitted_at: now, title: l.title, organiser: l.organiser, link: l.apply_url, answers: {}, status: 'added', listing_id: l.id }, l);
  const copy = (process.env.NOTIFY_EMAIL ?? '').trim();
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: SENDER, replyTo: { email: SENDER.email }, to: [{ email: to }], ...(isEmail(copy) ? { bcc: [{ email: copy }] } : {}), subject: t.subject, htmlContent: t.html, tags: ['submission-thanks'] }),
  });
  if (!res.ok) throw new Error(`Brevo said ${res.status}: ${mask((await res.text()).slice(0, 300))}`);
  console.log(`Thank-you about ${l.id} sent to ${mask(to)}${isEmail(copy) ? ', with a copy to Irina' : ''}.`);
  process.exit(0);
}
if (args.includes('--test')) {
  const to = (process.env.NOTIFY_EMAIL ?? '').trim();
  if (!to || !process.env.BREVO_API_KEY) { console.error('--test needs NOTIFY_EMAIL and BREVO_API_KEY.'); process.exit(1); }
  const x = samples();
  for (const m of [x.thanks, x.summary]) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: SENDER, replyTo: { email: SENDER.email }, to: [{ email: to }], subject: `[Test] ${m.subject}`, htmlContent: m.html, tags: ['submission-test'] }),
    });
    if (!res.ok) throw new Error(`Brevo said ${res.status}: ${mask((await res.text()).slice(0, 300))}`);
    console.log(`Test sent to NOTIFY_EMAIL: [Test] ${m.subject}`);
  }
  process.exit(0);
}

// ---- Tally ----
const TALLY = process.env.TALLY_API_KEY;
const BREVO = process.env.BREVO_API_KEY;
const NOTIFY = (process.env.NOTIFY_EMAIL ?? '').trim();
if (!TALLY) { console.log('TALLY_API_KEY isn’t set yet, so there is nothing to do.'); process.exit(0); }

type TallyQuestion = { id: string; title?: string; type?: string; fields?: { uuid?: string; title?: string; label?: string; options?: { id: string; text: string }[] }[] };
type TallyResponse = { questionId: string; answer?: unknown; value?: unknown; formattedAnswer?: unknown };
type TallySubmission = { id: string; submittedAt: string; isCompleted?: boolean; responses: TallyResponse[] };

async function tallyPage(page: number): Promise<{ questions: TallyQuestion[]; submissions: TallySubmission[]; hasMore: boolean }> {
  const res = await fetch(`https://api.tally.so/forms/${TALLY_FORM_ID}/submissions?page=${page}&filter=completed`, {
    headers: { Authorization: `Bearer ${TALLY}`, accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Tally said ${res.status}: ${mask((await res.text()).slice(0, 300))}`);
  return res.json();
}

/** All completed submissions since SINCE, newest first, as { id, submittedAt, answers by question title }. */
async function tallySubmissionsFrom(since: string) {
  const out: { id: string; submittedAt: string; answers: Record<string, string> }[] = [];
  for (let page = 1; page <= 10; page++) {
    const { questions, submissions, hasMore } = await tallyPage(page);
    const byId = new Map(questions.map((q) => [q.id, q]));
    const options = new Map(questions.flatMap((q) => (q.fields ?? []).flatMap((f) => (f.options ?? []).map((o) => [o.id, o.text] as const))));
    const text = (v: unknown): string => {
      if (v == null) return '';
      if (Array.isArray(v)) return v.map(text).filter(Boolean).join(', ');
      if (typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.name === 'string' && typeof o.url === 'string') return `${o.name} (uploaded in Tally)`;   // a file: its link carries a private token
        return Object.values(o).map(text).filter(Boolean).join(', ');
      }
      const s = String(v);
      return options.get(s) ?? s;
    };
    let older = false;
    for (const sub of submissions) {
      if (sub.submittedAt < since) { older = true; continue; }
      if (sub.isCompleted === false) continue;
      const answers: Record<string, string> = {};
      for (const r of sub.responses) {
        const q = byId.get(r.questionId);
        const title = (q?.title ?? q?.fields?.[0]?.title ?? q?.fields?.[0]?.label ?? r.questionId).trim();
        const value = text(r.answer ?? r.value ?? r.formattedAnswer);
        if (value) answers[title] = (answers[title] ? `${answers[title]}, ` : '') + value;
      }
      out.push({ id: sub.id, submittedAt: sub.submittedAt, answers });
    }
    if (!hasMore || older) break;
  }
  return out;
}


const pick = (a: Record<string, string>, re: RegExp) => Object.entries(a).find(([k]) => re.test(k))?.[1] ?? '';
const emailOf = (a: Record<string, string>) => {
  const v = pick(a, /email/i).trim();
  return isEmail(v) ? v : Object.values(a).find(isEmail)?.trim() ?? '';
};

// ---- --inspect: is Tally's format read right? Prints question names and answer shapes only, never answers ----
if (args.includes('--inspect')) {
  const { questions, submissions } = await tallyPage(1);
  const last = submissions[0];
  console.log(`Tally: ${submissions.length} on page 1, ${questions.length} questions. Latest: ${last?.submittedAt ?? 'none'}`);
  if (last) {
    const raw = new Map(last.responses.map((r) => [r.questionId, r] as const));
    const parsed = (await (async () => { const all = await tallySubmissionsFrom(last.submittedAt); return all.find((x) => x.id === last.id)?.answers ?? {}; })());
    for (const q of questions) {
      const r = raw.get(q.id);
      const v = r ? (r.answer ?? r.value ?? r.formattedAnswer) : undefined;
      const shape = v == null ? 'empty' : Array.isArray(v) ? `list of ${v.length} ${typeof v[0]}` : typeof v;
      const title = (q.title ?? q.fields?.[0]?.title ?? q.fields?.[0]?.label ?? q.id).trim();
      const got = parsed[title];
      console.log(`- ${title} [${q.type}] raw: ${shape}; read as: ${got ? (isEmail(got) ? 'an email address' : `text, ${got.length} chars`) : 'nothing'}`);
    }
    console.log(`Submitter email found: ${emailOf(parsed) ? 'yes' : 'NO'}; response keys: ${Object.keys(last.responses[0] ?? {}).join(', ')}`);
  }
  process.exit(0);
}

// ---- 1. Fetch ----
const saved = new Map(load().map((s) => [s.id, s]));
const fromTally = await tallySubmissionsFrom(SINCE);
let added = 0;
for (const t of fromTally) {
  if (saved.has(t.id)) continue;
  const answers = Object.fromEntries(Object.entries(t.answers).filter(([k, v]) => !/email/i.test(k) && !isEmail(v)));
  const s: Submission = {
    id: t.id, submitted_at: t.submittedAt,
    title: pick(answers, /name of/i) || 'Untitled submission',
    organiser: pick(answers, /^organiser/i),
    link: pick(answers, /link/i),
    answers, status: 'new',
  };
  saved.set(s.id, s); save(s); added++;
}
console.log(`Tally: ${fromTally.length} since ${SINCE.slice(0, 10)}, ${added} new saved.`);
if (!fromTally.length && saved.size === 0) console.log('(Nothing yet.)');

// ---- 2. Reply ----
if (!BREVO) { console.log('BREVO_API_KEY isn’t set, so no emails.'); process.exit(0); }
async function send(to: string, subject: string, html: string, tags: string[]) {
  if (DRY) { console.log(`DRY RUN: would email ${mask(to)}: ${subject}`); return; }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: SENDER, replyTo: { email: SENDER.email }, to: [{ email: to }], subject, htmlContent: html, tags }),
  });
  if (!res.ok) throw new Error(`Brevo said ${res.status}: ${mask((await res.text()).slice(0, 300))}`);
}
const live = async (id: string) => {
  for (let i = 0; i < 8; i++) {   // the scout's push deploys in a few minutes; wait up to ~4 minutes
    const res = await fetch(listingUrl(id), { method: 'HEAD' }).catch(() => null);
    if (res?.status === 200) return true;
    await new Promise((r) => setTimeout(r, 30_000));
  }
  return false;
};

const emails = new Map(fromTally.map((t) => [t.id, emailOf(t.answers)]));
const thanked: { s: Submission; l: Listing; html: string }[] = [];
const silent: Submission[] = [];
for (const s of saved.values()) {
  if ((s.status !== 'added' && s.status !== 'already-listed') || s.thanked_at || s.no_email) continue;
  const l = LISTINGS.find((x) => x.id === s.listing_id);
  if (!l) { console.log(`${s.id}: listing ${s.listing_id} isn't in listings.json yet, trying again later.`); continue; }
  if (!(await live(l.id))) { console.log(`${s.id}: ${l.id} isn't live yet, trying again later.`); continue; }
  const to = emails.get(s.id) ?? '';
  if (!to) { s.no_email = true; save(s); silent.push(s); console.log(`${s.id}: no email address, not thanked.`); continue; }
  const t = thankYou(s, l);
  await send(to, t.subject, t.html, ['submission-thanks']);
  s.thanked_at = new Date().toISOString(); save(s);
  thanked.push({ s, l, html: t.html });
  console.log(`${s.id}: thanked (${l.id}).`);
}

// ---- 3. Tell Irina: only when something from the form was added ----
const needs = [...saved.values()].filter((s) => s.status === 'needs-irina' && !s.irina_told_at);
if (!NOTIFY) console.log('NOTIFY_EMAIL isn’t set, so no summary.');
else if (thanked.length || silent.length) {
  const m = summary(thanked, needs, silent);
  await send(NOTIFY, m.subject, m.html, ['submission-summary']);
  const at = new Date().toISOString();
  for (const s of [...needs, ...thanked.map((t) => t.s), ...silent]) { s.irina_told_at = at; save(s); }
  console.log(`Summary sent: ${m.subject}`);
} else console.log(`Nothing added, so no email to Irina${needs.length ? ` (${needs.length} flagged, waiting)` : ''}.`);
