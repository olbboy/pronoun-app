# 04: Bespoke Gouache Illustrations & Pre-rendered Vietnamese Phonics Audio

**What to build:** Generate cohesive picture-book gouache illustrations (Bé Gà Nắng mascot, hero village, core vocabulary cards) via `image-generator` and pre-generate crisp Vietnamese phonics MP3 clips (`letters`, `digraphs`, `tones`, core words & spelling chains, praise phrases) with manifest under `apps/web/public/`.

**Blocked by:** 02: Vietnamese SGK Phonics Engine & Shared Contracts (TDD)

**Status:** ready-for-agent

- [ ] Cohesive gouache illustrations generated and optimized under `apps/web/public/illustrations/`
- [ ] Vietnamese phonics MP3 clips + `manifest.json` generated under `apps/web/public/audio/` (<5 MB total)
- [ ] Sample MP3 streams verified non-empty via `ffprobe`
