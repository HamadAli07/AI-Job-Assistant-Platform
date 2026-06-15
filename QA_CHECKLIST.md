# Manual QA Checklist — Full End-to-End Flow

> Run before every release. Walk through each step in a real browser; do not use stored sessions or DevTools tricks. Fail any step → log and fix.

## Environment

- [ ] Backend running on `:5000` (`cd server && npm run dev`)
- [ ] Frontend running on `:3000` (`cd client && npm run dev`)
- [ ] MongoDB Atlas reachable (no connection errors in server log)
- [ ] Browser DevTools Network tab open — watch for failed requests
- [ ] Use a fresh email each run: `qa-{timestamp}@test.dev`

---

## 1. Auth — Register

- [ ] Visit `http://localhost:3000` → redirected to `/login`
- [ ] Click "Create an account" → land on `/register`
- [ ] Try weak password (`weak`) → inline validation error shown
- [ ] Try mismatched confirm → `Passwords do not match` error
- [ ] Enter valid: name, email, strong password (8+, upper, number, special)
- [ ] Submit → redirected to `/onboarding`
- [ ] DevTools: refresh cookie set (`HttpOnly; Path=/`); access token NOT in localStorage

## 2. Onboarding (manual path)

- [ ] Welcome step: click "Set up manually"
- [ ] Role step: enter desiredRole + experience level → Next
- [ ] Skills step: add ≥3 skills (chip input, Enter to add) → Next
- [ ] Bio step: years of experience + short bio → Next
- [ ] Links step: optional LinkedIn / portfolio URLs → Finish
- [ ] Lands on `/onboarding/complete` then auto-routes to `/jobs`
- [ ] Sidebar shows the user's full name

## 3. Onboarding (resume path) — separate user

- [ ] Register a second user
- [ ] Welcome step: click "Upload my CV"
- [ ] Upload a real PDF (≤5 MB) — Groq AI parse runs
- [ ] Modal opens with parsed fields populated
- [ ] Edit a parsed field (e.g. desiredRole) → Apply
- [ ] Confirm extracted skills, experience, education are listed
- [ ] Apply → lands on `/jobs`

## 4. Profile — Edit & Persist

- [ ] Open `/profile` → all fields populated from registration/onboarding
- [ ] "Save changes" button is **disabled** (form pristine)
- [ ] Edit `fullName` → button **enables**
- [ ] Add a skill via the chip input → press Enter → chip appears
- [ ] Click "Add experience" → fill title/company/start → Save
- [ ] Click "Add education" → fill degree/institution/year → Save
- [ ] Submit form → toast "Profile saved"
- [ ] Reload page → all changes persist (especially experience + education)
- [ ] Sidebar still shows the user's name

## 5. Job Search — Multi-source

- [ ] Open `/jobs` → matched jobs auto-load (top 20)
- [ ] Search keyword "software engineer" → results appear from multiple sources
- [ ] Each job card shows: title, company, location, match score badge, source pill (Adzuna/Remotive/The Muse/Arbeitnow)
- [ ] Match score color-coded: green (Excellent ≥80) / blue (Good 60-79) / amber (Partial 40-59) / gray (Low <40)
- [ ] Open Filters → toggle "Remote only" → results re-filter
- [ ] Change "Country / Region" → results re-fetch (Adzuna respects, others client-filter)
- [ ] Toggle Platform pills (e.g. Remotive only) → results filter client-side without refetch
- [ ] Pagination Next/Previous → URL/state updates, results change
- [ ] "Clear filters" button restores defaults

## 6. Cache verification

- [ ] First search hits external APIs (look for `X-Cache-Hit: false` header in DevTools)
- [ ] Re-run identical search within 6h → `X-Cache-Hit: true`, sub-200ms response
- [ ] Open server log → no Adzuna/Remotive HTTP calls on 2nd search

## 7. Job Detail + AI Cover Letter

- [ ] Click a job card → land on `/jobs/[jobId]`
- [ ] Page shows: full title, company, location, salary if available, full description, "AI Cover Letter" section
- [ ] Match score breakdown visible (matched skills + missing skills)
- [ ] Tone selector visible: Professional / Enthusiastic / Concise
- [ ] Click "Generate Cover Letter" → loading state → letter appears within 15s
- [ ] Letter is 250–350 words (or <200 for Concise tone)
- [ ] Letter references job title + company + ≥1 of user's skills
- [ ] No "Here is the cover letter…" preamble (post-processing strips it)
- [ ] Click "Copy" → toast "Copied to clipboard"; paste in scratch app to verify
- [ ] Switch tone → click "Regenerate" → new letter, different style

## 8. Save to Tracker

- [ ] On job detail page, click "Save to tracker" → toast "Saved" or "Application created"
- [ ] Button state changes (disabled or shows "Saved")
- [ ] Open `/applications` → kanban board appears with 5 columns
- [ ] Saved job appears in the **Applied** column (or whichever default stage)
- [ ] Card shows: title, company, salary, source pill, match score, redirect URL link

## 9. Kanban Drag-Drop

- [ ] Drag the saved card from "Applied" → drop on "Interview" → card moves
- [ ] Toast confirms stage change
- [ ] Reload page → card stays in Interview column (persisted)
- [ ] Drop on "Offered" → moves
- [ ] Click card → notes/interview-date modal opens
- [ ] Add a note → Save → reload → note persists
- [ ] Right-click or button to delete → confirm dialog → card removed

## 10. Token Refresh + Session

- [ ] Stay idle on `/jobs` for 16 minutes (longer than 15-min access token)
- [ ] Try a search → request silently refreshes (DevTools Network: see `/auth/refresh` 200, then original request retries with new token)
- [ ] Hard reload on `/jobs` → AuthProvider hydrates → still logged in
- [ ] Log out → toast → redirected to `/login`
- [ ] Try to navigate to `/jobs` directly → redirected to `/login`
- [ ] Refresh cookie cleared from DevTools Application tab

## 11. Error Paths

- [ ] Login with wrong password → toast "Invalid credentials"
- [ ] Register with already-used email → toast "Email already in use"
- [ ] Generate proposal with empty user profile → graceful error (skill matching falls back)
- [ ] Stop the backend → /jobs page shows error state, not a white screen
- [ ] Restart backend → page recovers on retry

## 12. Browser Compatibility

- [ ] Chrome (latest) — full pass
- [ ] Firefox (latest) — full pass
- [ ] Safari — auth + jobs + proposals (kanban drag may differ slightly)

## 13. Responsive

- [ ] Mobile viewport (375px) — sidebar collapses to hamburger
- [ ] Kanban scrolls horizontally on mobile
- [ ] No horizontal scroll on /jobs
- [ ] Forms remain usable, buttons reachable

---

## Sign-off

| Tester | Date | Pass / Fail | Notes |
| --- | --- | --- | --- |
|  |  |  |  |
