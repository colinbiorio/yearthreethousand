# If the worst happens

What is kept of people's accounts, presences, memories, posts and holograms, and how it comes back. Everything the site
holds is on one disk, in the folder `DATA_DIR` (`/data` on the host): a file to a store.

| What went wrong | What brings it back | What is lost |
|---|---|---|
| One store is damaged, empty or gone | It mends itself at the next start: `hull.mjs` puts the newest good copy in its place (`safekeep.mjs`) | at most the last hour of that store, or since the start if the site had just begun |
| Something went wrong inside the stores (a bug, a mistake) | Go back to a moment in the last week, below | what was written to those stores since |
| The whole disk is lost or wrong | The host's own daily copy: Render, the service, **Disks**, a snapshot, **Restore** | everything since that snapshot, up to a day |
| A place in the one universe: what ground was lit, which stars were reached, their worlds | It mends itself at the next start, as a store does. A star's worlds are copied once and never go | at most the last hour's arrivals; a star whose page is there counts as reached whatever the list says |
| Uploads, or a published life's pictures | The host's daily copy only | up to a day |
| The host's account itself is gone | Nothing. No copy is kept anywhere else | everything |

Copies are in `DATA_DIR/.copies`, taken once an hour of each store that has changed. Every one of the last day is kept,
then the last of each day, and one goes a week after a newer took its place. They use at most 150 MB. The tray of what
people send their presences (`.sent.json`) has a share of its own, because it is the one store anyone signed in can make
large: it is copied once a day at the most, its newest three copies are kept (24 MB of them at the most), and they are
counted apart, so they take no room from the other stores' copies. If that one store is damaged, what was sent since its
last copy, up to a day, is gone from the tray (what a presence's room had of it is in the clippings store, copied hourly;
a picture no thing points to any more is swept when the site starts). A thing taken out is in no copy a week after the
next one was taken, as with every store. The worlds of each star
reached are beside them, one small copy each (about 13 MB if every star there is were reached). The ground itself is not copied: it is made again
the same from open surveys.

## Go back to a moment

In the host's Shell for the site:

1. See what there is: `node scripts/bring-back.mjs`
2. Look at it first, somewhere else. This changes nothing: `node scripts/bring-back.mjs --at 2026-12-24T18:00Z --to /tmp/then`
3. Ask for it, all or some: `node scripts/bring-back.mjs --at 2026-12-24T18:00Z --ask --only .posts.json,.comments.json`
4. Restart the site. It happens once, before any store is read. What stood there is set aside as `.<store>.json.before-<time>`
   for a month.

Whoever closed their account since that moment is forgotten again as the site starts. A password changed since then is the
old one again, so if accounts went back, tell people.

## Try it on your own computer

`DATA_DIR=<a folder> node server.mjs` runs the site on any folder of stores, such as the one step 2 writes.
`test/safekeep.test.mjs` does all of this with made-up people: it breaks the accounts and signs in again.

## What the founder can see

`GET /api/hull`, signed in as the founder: what broke, what was put back, and how many copies there are of each store.
