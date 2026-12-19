# 06: Learning Map, 5-Type Micro-Lesson Runner & Letter Tracing Canvas

**What to build:** Deliver winding 5-stage Learning Map (`/hoc`) with sticky stage banners and guidebook sheet, plus the unified Mobbin single-question Lesson Runner (`/bai-hoc/:lessonId`) with Listen & Pick, Blend Build, Tone Match, Pointer-Capture Letter Tracing Canvas, Word Story Reveal, slide-up bottom feedback banner, and Celebration sync screen.

**Blocked by:** 05: Frontend Design System, shadcn/ui, Landing & Onboarding

**Status:** ready-for-agent

- [ ] All 5 exercise types work smoothly with touch targets ≥ 56–72px and immediate audio feedback
- [ ] Tracing canvas uses `touch-action: none` and forgiving stroke tolerance
- [ ] Completing a lesson awards stars, updates mastery, and dispatches batched sync to `apps/api`
