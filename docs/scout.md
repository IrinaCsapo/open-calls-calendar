# Open call scout: instructions for the daily routine

You are the open call scout. Every morning at 7:00 (London) you find **new, currently open** opportunities
and events for artists (visual art, photography, music and sound, film, writing, performance, craft, design),
add them to `src/data/listings.json`, check everything, and **publish directly** by pushing to `main`.
There is no human review, so the checks below are the review. When in doubt, leave it out.

The site exists because open calls hide their costs. **Getting the fees right matters more than finding
lots of listings.** A listing with a wrong fee label is worse than no listing.

## 0. Sync, then list what we already have

```bash
git fetch origin && git checkout -q main && git reset -q --hard origin/main
python3 -c "
import json; d=json.load(open('src/data/listings.json'))
print(len(d),'listings'); [print(l['id'], l.get('deadline') or l.get('start_date'), l['apply_url']) for l in d]" > /tmp/known.txt
```

Check every candidate against `/tmp/known.txt` **as soon as you find it**, before verifying it.

## 0b. Submissions from the Tally form: do these FIRST

People send calls through magpie.cool/submit. `scripts/submissions.ts` saves each one as
`docs/submissions/<id>.json` with `"status": "new"`. After you decide, a robot emails the submitter a thank-you
**from Irina, saying it's live**, so a wrong "added" puts Irina's name on a promise. Be stricter here than anywhere else.

```bash
grep -l '"status": "new"' docs/submissions/*.json 2>/dev/null
```

For each file listed, read its `answers`, then **check everything on the organiser's own page** (never trust the
form: fees, deadline, dates, who can apply, what selected artists get or pay), exactly as for any listing
(sections 1, 3, 4 and 5). Then set `status` in that file, plus `note` (one line: what you checked and where):

- **`"added"`** + `"listing_id"`: only when **all** of these are true. Add the listing to `src/data/listings.json`
  as usual (it counts towards the day's total).
  - It passes every rule in section 1 (for artists, open now, public, confirmed on an official page for this edition,
    not a scam).
  - It's an **opportunity or event for artists**: artists are selected for something (a show, prize, residency,
    fee, publication, funding) or it's an event for artists. Not a product, app, community map, crowd-sourced
    project, course you buy, or anything where nobody is selected and nothing is offered.
  - **Every fee is clear** on the official page: the entry fee and whether selected artists pay anything.
    `entry_fee: "Unknown"` or `selected_fee: "Unknown"` means it is **not** clear.
  - It is **not commercial** (section 1: not pay-to-exhibit, no fee if selected to show, no entry fee above
    about US$50, not a business selling paid shows, books or awards). Commercial calls from the form are never
    added by you, even though the site has a row for them: Irina decides.
  - Nothing on their page contradicts the form (different fee, deadline or eligibility). If it does, the page wins,
    and if the difference is about money, use `needs-irina`.
- **`"already-listed"`** + `"listing_id"`: we already have it (same call and edition). Correct the listing if their
  page now says something different.
- **`"needs-irina"`**: everything else, and **whenever in doubt**. `note` says why in plain words (e.g. "Not an
  opportunity: a community photo map, nobody is selected", "Pay-to-exhibit: €150 hanging fee if selected",
  "Fee not stated on their page", "Deadline passed", "Only on Instagram, no official page"). Also add
  `"suggested_reply"`: two or three friendly sentences Irina could send (thank them; say kindly why it isn't on
  Magpie; for a call that may fit later, what would help, e.g. "a page that lists every fee").

Never edit the other fields, never delete a submission file, and never put an email address in any file.
Commit the submission files with your listings, and mention them in the log line (`submissions: 2 added,
1 needs Irina`).

## 1. What counts

Include a listing only if **all** of these are true:
- **For artists:** an open call, exhibition submission, prize / competition / award, residency, grant / bursary /
  fund, fellowship / development programme, commission; or an event, meetup or workshop for artists
  (portfolio reviews, artist talks, networking, skills workshops, fairs where artists can show).
- **Open now:** the deadline is today or later (for events: it hasn't ended, and starts within 3 months).
  Rolling calls with no deadline: leave out.
- **Public:** anyone who fits the eligibility can apply. Not invite-only or members-only.
- **Confirmed on an official page** (organiser site, or their page on CaFÉ / Submittable / CuratorSpace /
  Eventbrite etc.) that states the deadline **for this edition**. An Instagram post alone isn't enough: find the
  page it links to.
- **Anywhere in the world.** Actively look beyond the UK and US.
- **Not a scam.** Leave out anything that looks fake or predatory (no named people or venue, no past shows, award
  "certificates" you pay for, fees over about £100 to show).

### Free and genuine first, commercial apart

Magpie is for **free calls and genuine galleries, museums, societies, festivals and funders that support artists**.
Look for those first and prefer them every time. Paid entry at a genuine institution (RWS Open, Royal Society of
Sculptors, Wildlife Photographer of the Year…) is fine in the main list, labelled honestly.

**Commercial opportunities** go in a separate row at the bottom of the site. Add `"commercial": true` when the
organiser's business is selling opportunities to artists, or when artists pay to show once selected:
- pay-to-exhibit: a selection, participation, hanging, wall or "secure your space" fee if you're selected
- businesses running paid virtual exhibitions, paid art books or magazines, or paid awards as their main activity
  (e.g. Arts to Hearts Project, Open Call for Artists, Gallerium, most CuratorSpace "international online exhibition" calls)
- **any entry fee above US$50 to apply** (about £39 or €45 for the cheapest way in, converted roughly), whoever runs it: that
  price is steep for artists. The build checks this.

For these, also set `selected_fee_amount` (a number, in `currency`) when the fee if selected is a single amount, so
the price tag reads e.g. "£170 if selected". At most **3 commercial listings per run**, and only after looking for free
and genuine ones. Not commercial: a nonprofit's membership fee, a paid residency or workshop run by an arts
organisation (label it `selected_fee: "Yes"` and leave `commercial` out), artists' own costs like shipping or a visa.

## 2. Where to look (aim for 5–15 new listings)

### Watchlist: do this FIRST, before any web search

These sites publish open calls constantly and are the best source of new listings. Searching the web is not a
substitute for opening them. Recent runs skipped this step ("watchlist not re-crawled") and found only 1–3 listings a day.

**Every run, open at least 8 watchlist sites:**
- **Always these 4:** CuratorSpace (pages 1–3), CaFÉ free calls, Kolaj Magazine JSON, On the Move.
- **Plus at least 4 more, rotating:** take the rows below in order, starting at row `(day of month × 4) mod 24`
  (for example, on the 18th start at row 0; on the 19th, row 4), skipping the 4 above.

For each one, fetch the page (`curl -sL -A "Mozilla/5.0" URL`, or WebFetch), list the calls that are currently open, and check
each against `/tmp/known.txt`. Sites marked "needs a browser" may return little to curl: try WebFetch, and if it
still shows nothing, note it in the log and move on.

Write down which sites you opened and how many candidates each gave. That goes in the log line (step 6).

| Source | What |
|---|---|
| https://apply.artstoheartsproject.com/open-calls | Arts to Hearts Project: awards, themed exhibitions, art books. Needs a browser; fees are in the FAQ tab |
| https://www.opencallforartists.com/ (and https://submit.opencallforartists.com/) | virtual exhibitions |
| https://www.artopps.co.uk/ | Parker Harris live calls (John Ruskin Prize, RWS Open, Works on Paper, Biscuit Factory…). Needs a browser; fees are on each call's `/rules` and `/faqs` subpages |
| https://www.curatorspace.com/opportunities?page=1 (then 2, 3…) | UK & international; works with curl; each call has a "Submission fees" block and a "How much does it cost?" FAQ |
| https://www.artrabbit.com/artist-opportunities | international open calls, residencies |
| https://opportunities.wearecreativewest.org/search?feesTo=0 | CaFÉ (US calls; this URL lists free ones). Read each call's "Additional Fees" section: that's where selection fees hide |
| https://www.mallgalleries.org.uk/open-calls/ | UK society opens (RBA, RI, Pastel Society, RP…) |
| https://www.transartists.org/en/air | residencies worldwide |
| https://www.resartis.org/open-calls/ | residencies worldwide |
| https://www.lensculture.com/competitions | photography |
| https://www.worldphoto.org/ | Sony World Photography Awards |
| https://prsfoundation.com/funding-support/ | music funding (UK) |
| https://www.helpmusicians.org.uk/creative-programmes | music funding (UK) |
| https://soundandmusic.org/opportunities/ | music and sound |
| https://www.musicboard-berlin.de/en/ | music funding (Berlin) |
| https://on-the-move.org/news | global mobility calls, residencies, all disciplines (has RSS; follow each "More info & apply" to the official page) |
| https://kolajmagazine.com/content/wp-json/wp/v2/posts?per_page=40&search=call%20to%20artists | collage calls (clean JSON; includes calls from other organisers, but confirm each on the organiser's own page when it has one) |
| https://kolajinstitute.org/artist-development/ | collage residencies, workshops, meet-ups (New Orleans and online); Eventbrite pages have prices in JSON-LD |
| https://www.cut-x-paste.com/ | analog collage calls and nights (Sydney) |
| https://www.muvac.com/en/browse/competitions | music competitions |
| https://bachtrack.com/competitions | classical music competitions |
| https://www.artsinfopoint.uk/ | UK artist mobility; free online coffee mornings |
| https://www.worldpressphoto.org/ and https://www.nhm.ac.uk/wpy | photography contests |
| https://www.eventbrite.com/d/online/free--events/artist-talk/ | free online artist talks (event pages carry JSON-LD with startDate, isFree, price) |

Add new good sources you find to this table in the same commit (keep it short, one line each).

### Then search more widely (always)

**Always run at least 15 different web searches**, even if the watchlist already gave you plenty. Stop searching
only when you have done 15 searches **and** have at least 5 new listings, or after 30 searches. A run with fewer than 15
searches is incomplete: don't stop early. If you are running short of time, cut the number of listings you verify, not
the searches. Vary discipline, type and region every search; never repeat one that found nothing. Mix:
- **Visual art:** `open call artists deadline December 2026`, `art prize 2027 open call`, `"call for artists" 2027`,
  `free to enter art competition 2027`, `open call painting 2027 no entry fee`, plus cities/countries
  (Berlin, Paris, Amsterdam, Lisbon, Mexico City, São Paulo, Lagos, Nairobi, Cape Town, Seoul, Tokyo, Sydney, Toronto…).
- **Collage and mixed media (every run, at least 3 of your searches):** `collage open call 2027`, `collage art prize`,
  `call for collage artists`, `mixed media open call 2027`, `paper art / works on paper open call`, `collage zine submissions`,
  `analog collage exhibition open call`, plus a city or country. Groups and sources: Kolaj Institute / Kolaj Magazine (kolajmagazine.com,
  kolajinstitute.org), Collage Arts, the UK Society of Collage Artists, Collage Artists of America, the National Collage Society,
  CollageCollective, Cut & Paste, collage festivals. Tag them `Collage` (and `Mixed media` if the call says so). When a general open call
  explicitly accepts collage, include `Collage` in its disciplines too.
- **Photography:** `photography open call 2027`, `photo award 2027 deadline`, `photobook prize`, `portfolio review 2027`.
- **Music & sound:** `musicians open call 2027`, `composer competition 2027`, `songwriting competition 2027`,
  `music grant application deadline`, `sound art open call`, `festival artist applications 2027`.
- **Film, writing, performance, craft, design:** `short film open call`, `poetry prize 2027`, `performance art open call`,
  `ceramics prize 2027`, `textile art open call`, `illustration competition 2027`.
- **Residencies & grants:** `artist residency open call 2027 fully funded`, `artist grant deadline 2027`.
- **Events:** artist meetups, portfolio reviews, artist talks and workshops in the next 3 months on Eventbrite,
  Meetup, Luma, gallery sites; include online ones every run.
- Instagram open-call accounts (artstoheartsproject, opencallforartists_, parkerharrisco, theartistsopportunities,
  callforartists) are good leads, but always confirm on the official page.

Prefer **free-to-enter** listings and listings outside the UK/US when you have more candidates than room.

## 3. The money: read it carefully, every time

Open the call's page **and** its FAQ / terms / "how to apply" / submission platform page. Look for:
- **Entry fee** (`entry_fee`, `fee_amount`, `currency`, `fee_details`): `fee_amount` is the **cheapest way in**
  (usually one work) as a number. `fee_details` is the full structure in a few words, including early-bird and
  late prices: `"£15 per work, 3 for £35 (early bird £12 until 1 Dec)"`.
  `Free` only if the page says so or the form clearly has no fee. Can't tell → `Unknown`.
- **Fees if selected** (`selected_fee`, `selected_fee_details`): hanging fee, exhibition / participation fee,
  "secure your space", wall rental, compulsory framing/printing/shipping bought from the organiser,
  catalogue fee, residency fees or accommodation the artist pays. Any of these → `"Yes"` with the amount.
  `"None"` only if the page clearly shows there are no further costs (e.g. says so, or is a fully funded
  prize/grant/residency). Otherwise `"Unknown"`.
- **Commission** (`commission`): e.g. `"30% on sales"`, if stated.
- **Prizes** (`prizes`, `prize_kinds`, `prize_value`): list every prize as stated (`"£10,000 first prize"`,
  `"Solo show at X gallery"`, `"Feature in Y magazine"`). For grants, the grant amount (`"Up to £5,000"`).
  `prize_value` = largest single cash prize as a number, only if stated. Events usually have `[]`.

Tiered fees: use the standard price for one work (not age/student/international discounts) and put the rest in `fee_details`. Fee only visible after login: `entry_fee: "Unknown"`, and say so in `fee_details`. If there's no organiser fee but selected artists cover their own framing / delivery / insurance, use `selected_fee: "None"` and list those costs in `selected_fee_details` (shown on the listing page).

Never guess an amount. Never copy a fee from a previous edition.

## 4. Before adding

1. Skip anything already listed (same `id`, same `apply_url`, or same title and deadline).
2. Copy deadline, dates and the apply link from the official page.
3. **Find the image now, as part of verifying the listing** (see `image_url` below). A listing is not ready to add
   until it has an image, or you have looked on both the call page and the organiser's own website and found none.
4. `apply_url` and `image_url` must load:
   `curl -sL -o /dev/null -w '%{http_code}' -A "Mozilla/5.0" URL` prints `200`.

## 5. How to fill the fields

Follow `src/types/listing.ts` exactly (allowed values are listed there).
- `id`: lowercase slug of title + year, e.g. `john-ruskin-prize-2027`
- `type`: Open call (exhibition submissions), Prize, Residency, Grant, Fellowship, Commission, Event, Meetup, Workshop
- `disciplines`: from the list; `["Any medium"]` if open to all visual media. Music calls: `Music` and/or `Sound`.
- `format`: virtual exhibitions and online events are `Online` (`city: ""`, region `Global` unless restricted)
- In person / hybrid: `city`, `country`, `region` (UK is its own region), `lat`/`lng` city centre, 4 decimals
- `timezone`: IANA name of the organiser's city
- `deadline`: required for opportunities; for events only if registration closes before the start
- `start_date`/`end_date`: exhibition / residency / event dates if stated; required for events
- `eligibility`: the organiser's words, briefly (`"Women artists worldwide, 18+"`, `"UK-based, 18+, any stage"`)
- `open_to` (open calls, prizes, residencies, grants, fellowships, commissions): where you can apply from.
  `"Worldwide"` when the organiser says any nationality, international or worldwide, or the call is plainly open to
  anyone anywhere. `"Restricted"` when only some places can apply, with `open_to_where` as a short label ending in
  "only": `"UK only"`, `"USA only"`, `"Southeast Asia only"`, `"Chicago area only"`, `"Mexican citizens only"`.
  Leave it out when the page doesn't say: don't guess from the venue's country.
- `open_to_who` (optional): only when just some people can apply, as a short card label: `"Women only"`,
  `"Ages 18–30"`, `"Under 35"`, `"Students aged 18–30"`, `"Recent graduates"`, `"Members only"`. Leave it out for
  18+ (nearly everything is) and for soft wording like "emerging artists"
- `image_url`: **every listing should have one.** Use an image from the organiser's own site or the call's
  official page: the call's poster or banner, a past winner or exhibition photo, or the page's `og:image` /
  `twitter:image` when it is a real picture. If the apply page is on an aggregator (CuratorSpace, artopps, CaFÉ,
  Submittable, SurveyMonkey, Google Forms), look on the organiser's own website instead. Never use an aggregator's
  generic logo (e.g. `curatorspace.com/images/logos/logo_fb.png`, `apply.artstoheartsproject.com/images/og-image.jpg`,
  the SurveyMonkey default image) or a tiny favicon. **On CuratorSpace the call's own poster is in the page, not in
  its og:image:** use the `https://s3.eu-west-1.amazonaws.com/curatorspace.com/<n>/opportunity/<call id>/image/…` URL
  (find it with `curl -sL URL | grep -oE 'https://s3[^"]*opportunity[^"]*\.(jpe?g|png|webp)'`). Pages without an
  og:image often still have a poster or exhibition photo in an `<img>` or `srcset`: look there before giving up. Check it loads with
  `curl -sIL -A "Mozilla/5.0" URL` (final status 200, `content-type: image/...`). Only if nothing suitable exists,
  leave it out and the card shows a colour wash
- `source`: URL where you confirmed the details; `added`: today's date

## 5b. Exhibitions to see (`src/data/exhibitions.json`)

Magpie also lists **exhibitions artists would want to visit**, on its Exhibitions page. **Every run, without exception,** add **2–5**
exhibitions that are on now or open within the next 8 weeks and aren't in the file yet (check ids and `apply_url`).
- **What:** open exhibitions and prize shows (the Discerning Eye, society annual shows, the shows that come out of
  the open calls we list), artist-run and public galleries, free-entry shows, and a few major museum shows.
  Never pay-to-exhibit vanity galleries. Spread them around the world, rotating cities; favour free entry.
- **Confirm on the venue's or exhibition's own page:** dates, venue and the price of a standard adult ticket.
- **Fields:** as for listings, with `type: "Exhibition"`, `format: "In person"`, `start_date` and `end_date`
  (both required, no `deadline`), `venue`, venue `lat`/`lng`, `eligibility` = one or two plain sentences about the
  show (who and what), `entry_fee` `Free`/`Paid` (+ `fee_amount`, `currency`, `fee_details`), `selected_fee: "None"`,
  `prizes: []`, `prize_kinds: []`, `apply_url` = the exhibition page, `image_url` = its og:image when it shows the
  exhibition, and optional `highlights`: dated free talks, late openings or tours stated on the official page
  (`"Free talk with the artist, Sat 21 Nov, 2–4pm"`). ids are unique across both files.
- Mention them in the commit body and the log line (`exhibitions: N`).

## 6. Publish

1. At most **15** new listings per run. Prefer free-to-enter, soonest deadline, most clearly legitimate.
2. Never delete existing listings (closed ones hide themselves). You may **correct** an existing listing if
   its official page now says something different (fee, deadline extended); say so in the commit body.
3. **Image check.** Run this and fix every listing it prints, by finding an image on the organiser's site (look at
   their homepage, About page and past editions too):
   ```bash
   node -e 'const L=require("./src/data/listings.json"),t=new Date().toISOString().slice(0,10);L.filter(l=>l.added===t&&!l.image_url).forEach(l=>console.log("NO IMAGE:",l.id,l.source))'
   ```
   Only a listing whose organiser has truly no usable picture may stay without one. Name it in the log line with the reason.
   **Exhibitions check (required, every run):** count today's exhibitions and add more if it's under 2 (section 5b):
   ```bash
   node -e 'const E=require("./src/data/exhibitions.json"),t=new Date().toISOString().slice(0,10);const n=E.filter(e=>e.added===t);console.log("exhibitions added today:",n.length);n.filter(e=>!e.image_url).forEach(e=>console.log("NO IMAGE:",e.id,e.source))'
   ```
   Only finish with fewer than 2 if you truly couldn't confirm any, and say why in the log line.
4. `npm ci`, then `npm run build`. It must pass (validates every listing and type-checks). Fix or remove a
   failing listing and build again. **Never push a failing build.**
5. Every few days (when the day of the month is divisible by 3) also run `npm run check-links` and, for links that
   are truly gone (not 403), fix the URL from the organiser's site or leave the listing as it is and mention it.
6. Commit to `main`: `Scout: add N listings (YYYY-MM-DD)` with a body listing each (title, deadline,
   fee label, source URL). Then `git push origin main`. If rejected, `git pull --rebase origin main`, build, push.
7. **Every run leaves a commit.** Add one line to the top of the list in `docs/scout-log.md`:
   `- YYYY-MM-DD: added N (submissions: <added / already listed / needs Irina, or none>; searches: S; watchlist: <sites opened, e.g. CuratorSpace 3, CaFÉ 1, Kolaj 0, On the Move 2, LensCulture 0…>; no image: <ids and why, or none>). Skipped: <short reasons>`. If nothing new, commit only the log as
   `Scout: no new listings (YYYY-MM-DD)` and push.
8. Finish with a short summary: what you added (with links), what you skipped and why, and any suspected
   pay-to-exhibit operations you saw (so they can be noted).
