# ARENA-SCI-002 — المختبر المعجمي الريفي

**CANDIDATE — NOT APPROVED — NOT LOCKED.** Code only on the development branch. Do not publish the lexicon or recordings, merge, train on the isolated test set, or deploy before explicit authorization, rights review and physical Safari verification. The existing Dutch/Arabic lessons and existing listening lab are not modified. The new page links to the existing listening lab rather than reimplementing its blind WAV review.

## Private use

1. Serve the repository on a controlled HTTPS origin (or localhost for development); do not place the source CSV in the server's public tree. A secure context is needed for SHA-256 and microphone access. A temporary private preview is not a permanent site; don't use it as a substitute for authorized deployment.
2. Download the SCI-001 file `ARENA_SCI_001_tarifiyt_all_1688_joined.csv` from the user's private Drive and select it on the device. The page checks SHA-256 `4781cf068b089d8de85ed938bc8ce97b90e40565e800c26e0f3b5ad2788329b6` before accepting it, and verifies 1,688 unique raw IDs, 1,533 unique word IDs and 1,310 meaning IDs, plus source/CLDF ID joins. No lexical dataset is committed or fetched by the page. The source CSV stays in memory and must be selected again after reload. Search uses Unicode-normalized matching, without changing source spellings.
3. Open a result; review, save, and optionally record after explicit consent. Audio is stored as a Blob in origin-local IndexedDB and attached to **raw entry ID + Word_ID + Parameter_ID**; each row is separate because a Word_ID can have multiple meanings. Replacing or deleting a recording requires confirmation; no personal information is requested. A 30-second limit applies to each recording. See Safari limitations below.
4. Export review JSON/CSV and, separately, recordings ZIP with an ID manifest. Exports are manual local downloads. CSV cells beginning with spreadsheet formula characters are apostrophe-prefixed; use JSON for exact text and import IDs as strings to avoid spreadsheet number rounding. Export files and audio are sensitive and may identify a person; share only with informed permission. Deleting browser data, browser eviction or private mode can erase local work. Back up securely. No import/restore of review or recording exports is implemented.

## Arabic integration (SCI-011)

No Arabic translation or vocalized spelling is invented. An optional locally selected UTF-8 CSV can add candidate data, with exact headers `raw_ID,arabic_candidate,arabic_meaning` (one entry per original raw_ID, no duplicates/unknown IDs). A CSV may omit entries; missing entries remain pending. Candidates are held in memory only and must be reselected after reload. They are unapproved and do not mutate WOLD. A local reviewer can propose spelling/meaning separately in the review fields. Until actual SCI-011 material is available, no claim is made about its content or schema.

## Counts and provenance

Counters are entry-based, not distinct words: reviewed = local saved non-empty pronunciation decision (including unsure), corrected = nonempty spelling/meaning/dialect note or dialect checkbox, recorded = local audio present, remaining = total minus reviewed. Categories can overlap and do not constitute approval. Data source: Maarten Kossmann, *Tarifiyt Berber vocabulary*, WOLD 2009; repository snapshot `1df62b9bdc7292b35982aea49b4d5bd1951f6f3e`, CC BY 4.0. `raw_Form` is shown unchanged; `cldf_Segments` is attributed CLDF segmentation, not a validated phonetic recording. Each linked original word ID may correspond to several entries. See SCI-001 recovery package and license.

## Privacy and compatibility

There is no network submission. CSP forbids `connect-src`, limits scripts/styles to same origin and media to blobs, and blocks forms; the code has no fetch, server endpoint, analytics, or training path. It still loads its own code, logo and icon from the origin. IndexedDB is shared by tabs on the same origin: concurrent edits can overwrite each other; use one tab at a time. Local browser storage is not encrypted against other users of the device. Network access is used only if the user follows links to other pages. The separate recording ZIP contains personally identifying audio; avoid uploading it to a public site.

MediaRecorder MIME selection supports Safari's `audio/mp4` when available, then WebM; if unavailable the UI reports this. Actual iPhone microphone permissions, playback, IndexedDB survival, backgrounding, and download behavior **must be tested on a physical iPhone**; simulator/mocked tests do not establish these. Closing or backgrounding while recording may interrupt or lose the current take. Audio is not recorded until checkbox consent and a separate start click. Storage failure is surfaced; an existing take is not replaced until a successful IndexedDB transaction.

## Tests

`NODE_PATH="$PWD/.cache/jsdom/node_modules:$PWD/.cache/sci002-deps/node_modules" SCI001_CSV="$PWD/.cache/arena-sci-001/delivery/extracted/tarifiyt_all_joined.csv" node tests/sci002.test.cjs`

Dependencies for testing only: jsdom and fake-indexeddb (not bundled in production). The source path is private and optional; without it, synthetic data is used. Tests must not upload data or audio. The included fflate 0.8.2 ZIP library is MIT licensed; see `vendor/FFLATE-LICENSE`.

`tests/sci002-browser.cjs` and `.github/workflows/sci002-candidate-tests.yml` run a separate real Chromium mobile-viewport check with an entirely generated 1,688-row fixture and a synthetic microphone. Its fingerprint is mocked solely for that synthetic fixture; it does not download, store or publish the real WOLD CSV or use isolated test recordings. This is not an iPhone or Safari test.
