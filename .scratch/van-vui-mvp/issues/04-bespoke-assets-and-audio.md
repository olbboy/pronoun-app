# 04: Bespoke Gouache Illustrations & Pre-rendered Vietnamese Phonics Audio

**What to build:** Generate cohesive picture-book gouache illustrations (Bé Gà Nắng mascot, hero village, core vocabulary cards) via `image-generator` and pre-generate crisp Vietnamese phonics MP3 clips (`letters`, `digraphs`, `tones`, core words & spelling chains, praise phrases) with manifest under `apps/web/public/`.

**Blocked by:** 02: Vietnamese SGK Phonics Engine & Shared Contracts (TDD)

**Status:** done

- [x] Cohesive gouache illustrations generated and optimized under `apps/web/public/illustrations/`
- [x] Vietnamese phonics MP3 clips + `manifest.json` generated under `apps/web/public/audio/` (<5 MB total)
- [x] Sample MP3 streams verified non-empty via `ffprobe`
