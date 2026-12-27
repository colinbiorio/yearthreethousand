# The site changed without being away

`swap.mjs` keeps the machine and its disk, and changes only the program running on it. **It is on** since
27 December 2026: Render starts it, and it takes the updates. Why it is built, and how it works, is at the top of the file.

## Switching it on (as it was done)

First see that the branch `live` stands at the newest commit of `main`. A job on GitHub (`.github/workflows/live.yml`) tests
each new `main` and moves `live` there when everything has passed, a few minutes after a merge. Then, in Render, on the
site's service, under Settings:

1. **Auto-Deploy**: Off.
2. **Start Command**: `node swap.mjs`. Saving it makes one ordinary update, with the ordinary gap.

The service is managed by a Blueprint, so `render.yaml` must say the same two things (`autoDeploy: false`,
`startCommand: node swap.mjs`), or its next sync puts the old ones back. The first check in `test/swap.test.mjs` holds it to that.
Saving did not start an update by itself: Manual Deploy → Deploy latest commit did.

The log then says `[swap] the door is open`. From here on an update is: merge to `main`, wait for the tests, and the
site changes by itself, within about half a minute of their passing.

## Switching it off

1. **Start Command**: `npm start`.
2. **Auto-Deploy**: On Commit, and then Manual Deploy → Deploy latest commit.
3. The same two in `render.yaml` (`startCommand: npm start`, `autoDeploy: true`), and the first check in `test/swap.test.mjs`.

The job on GitHub can stay, or be taken away with `.github/workflows/live.yml`.

## What to know while it is on

- It takes only the commit that is `main` and has passed everything. While main is ahead of `live`, it waits.
- A version that does not answer on an empty folder is never put on. One that does not answer on the data, or ends by itself
  three times in a minute in its first ten or so, is taken off, and the one before it comes back. That commit is not tried
  again: mend it with a new one. What a version wrote before it was taken off stays written.
- `[skip render]` in a commit means nothing to it.
- A reply that is being written is finished first: the change waits until no AI is thinking or speaking for anybody, five
  minutes at most, while the site goes on as it was. After five minutes it changes all the same. A reply cut then is said to
  be, in the page, and is not asked again by itself, so nothing is paid for twice unasked.
- These still take an ordinary update (Render → Manual Deploy): a change to `swap.mjs` itself, a new setting in Render, and
  a version that needs something installed.
- When Render starts the machine again, it fetches what ran last before it opens. If GitHub cannot be reached for a minute, it
  opens with the version Render last built, so press Manual Deploy now and then to keep that one recent.
- `scripts/ship.mjs` waits for the new commit in `/api/health`, which goes on saying what is running.
