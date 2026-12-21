# Test results — Animal Names admin APIs

- Run: 2026-12-18T11:29:39.143Z
- Server: http://localhost:3000
- Result: **77/77 passed** (0 failed)

| # | Check | Status | Detail |
|---|-------|--------|--------|
| 1 | login rejects wrong password | ✅ | status=401 |
| 2 | anonymous access blocked | ✅ | status=401 |
| 3 | admin login succeeds | ✅ | role=admin |
| 4 | viewer cannot write | ✅ | status=403 |
| 5 | editor cannot manage users | ✅ | status=403 |
| 6 | create category | ✅ |  |
| 7 | update category | ✅ |  |
| 8 | duplicate slug rejected | ✅ | status=400 |
| 9 | create animal (draft) | ✅ | status=201 |
| 10 | upload 3 photos at once | ✅ | status=201 got=3 |
| 11 | first photo auto-became cover | ✅ |  |
| 12 | reorder gallery (photo 3 gets sort_order 1) | ✅ |  |
| 13 | set photo 3 as cover | ✅ |  |
| 14 | upload pronunciation (en) | ✅ | status=201 |
| 15 | replace pronunciation (en) — not duplicated | ✅ | status=200 replaced=true |
| 16 | upload pronunciation (de) | ✅ |  |
| 17 | upload animal sound | ✅ | status=201 |
| 18 | pronunciation without language rejected | ✅ | status=400 |
| 19 | uploaded audio served from media storage | ✅ | 200 audio/wav |
| 20 | uploaded photo served from media storage | ✅ |  |
| 21 | draft animal NOT in app feed | ✅ |  |
| 22 | publish animal succeeds | ✅ | status=200 |
| 23 | publish warnings include media check | ✅ | [] |
| 24 | published animal APPEARS in app feed | ✅ | items=20 (before=19) |
| 25 | feed card has cover photo | ✅ | /media/photos/1797593379005-12313226.png |
| 26 | feed card carries translations | ✅ | Tukan |
| 27 | feed grew by exactly one animal | ✅ |  |
| 28 | detail returns 3 photos in reordered order | ✅ | first=66 |
| 29 | detail returns pronunciations by language | ✅ | ["de","en"] |
| 30 | detail returns animal sound | ✅ |  |
| 31 | detail view logged (analytics) | ✅ |  |
| 32 | feed settings readable | ✅ |  |
| 33 | feed settings updatable | ✅ |  |
| 34 | manual vertical reorder accepted | ✅ |  |
| 35 | discover returns random subset | ✅ | items=5 |
| 36 | animal of the day resolves (scheduled or auto) | ✅ | scheduled: Lion |
| 37 | schedule animal of the day | ✅ |  |
| 38 | scheduled AOTD date returns toucan | ✅ | toucan |
| 39 | recommendation created (toucan→toucan blocked) | ✅ | status=400 |
| 40 | comments OFF by default | ✅ |  |
| 41 | app comments rejected while disabled | ✅ | status=403 |
| 42 | comments accepted once enabled (pending) | ✅ | status=201 |
| 43 | blocked-words filter works (word not on list passes moderation queue) | ✅ | status=201 |
| 44 | moderation queue lists pending comments | ✅ | pending=4 |
| 45 | Tim’s comment found in moderation queue | ✅ |  |
| 46 | approve comment | ✅ |  |
| 47 | app sees approved comments only | ✅ | count=1 |
| 48 | like via app API | ✅ |  |
| 49 | bookmark via app API | ✅ |  |
| 50 | collection shows liked + bookmarked | ✅ |  |
| 51 | saved filter created | ✅ |  |
| 52 | share event accepted | ✅ |  |
| 53 | report created | ✅ |  |
| 54 | report appears in moderation list | ✅ | open=2 |
| 55 | resolve report | ✅ |  |
| 56 | parental controls + screen time saved | ✅ |  |
| 57 | paw logo upload | ✅ | /media/branding/1797593379100-63bd8e80.png |
| 58 | splash artwork upload | ✅ |  |
| 59 | appearance colors + navigation saved | ✅ |  |
| 60 | six screens exist | ✅ | home,discover,categories,detail,collection,more |
| 61 | screen text + config editable | ✅ |  |
| 62 | languages listed | ✅ | en,de,es,fr |
| 63 | language added | ✅ |  |
| 64 | sound defaults saved | ✅ |  |
| 65 | notification scheduled | ✅ |  |
| 66 | help page saved | ✅ |  |
| 67 | app bootstrap returns branding+screens+settings | ✅ | primary=#3EC27F |
| 68 | overview totals present | ✅ | views=270 likes=16 plays=131 |
| 69 | overview daily series (14 days) | ✅ |  |
| 70 | missing-media report generated | ✅ | problems=0 |
| 71 | animals CSV export includes toucan row | ✅ | rows=22 |
| 72 | CSV import creates animal | ✅ | {"created":1,"updated":0,"errors":[],"warnings":[]} |
| 73 | imported sloth (published) in app feed | ✅ |  |
| 74 | audit log records publish action | ✅ | entries=37 |
| 75 | audit log records audio replace | ✅ |  |
| 76 | audit log records csv import | ✅ |  |
| 77 | cleanup: test animal removed from feed | ✅ |  |