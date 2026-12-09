# Implementation Plan: TOEIC Part 7 Mini Test

## File Structure
- `index.html`: Main application shell with two tabs (`Làm bài` and `Admin`), student name modal, test container, result summary banner, and admin dashboard.
- `styles.css`: Clean, modern, responsive styling with split-pane passage + question cards, clear radio options, and admin table styling.
- `data.js`: Complete structured data for all 10 passages and 29 questions (147–175) plus the official answer key.
- `config.js`: Default configuration (including optional pre-filled `APPS_SCRIPT_URL`, `ADMIN_PASSCODE = "<server-verified>"`).
- `app.js`: Application logic for name gate, rendering passages/questions, progress tracking, grading, detailed answer review, `localStorage` + Google Apps Script sync, CSV export, and Admin passcode lock.
- `google-apps-script/Code.gs`: Ready-to-deploy Google Apps Script backend for Google Sheets integration.
- `README.md`: Instructions for using the app and connecting Google Sheets (Apps Script) in 3 minutes.

## Deployment Plan
1. Initialize git repository in `toeic-part7-minitest`.
2. Create public GitHub repo `toeic-part7-minitest` via `gh repo create`.
3. Push `main` branch and enable GitHub Pages via `gh api` or `gh` CLI.
4. Verify live GitHub Pages URL.
