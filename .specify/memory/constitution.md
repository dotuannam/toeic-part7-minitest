# TOEIC Part 7 Mini Test Constitution

## Tech Stack & Architecture
- **Frontend**: Pure static HTML5, CSS3, and Vanilla ES6+ JavaScript (zero build step, ideal for GitHub Pages).
- **Storage**: Dual-mode persistence:
  1. **Cloud Sync**: Google Apps Script Web App (`fetch` POST/GET to Google Sheets) for centralized cross-device results.
  2. **Local Fallback**: `localStorage` so submissions are always preserved locally and work offline or before cloud setup.
- **Security**: Admin tab protected by passcode bảo mật xác thực qua máy chủ (client-side gate for UI access).

## Quality Standards
- **Accuracy**: 100% faithful transcription of all 10 reading passages (Questions 147–175, 29 questions total) and the official answer key.
- **UX**: Clean, responsive, distraction-free reading + question layout (side-by-side split view on desktop, stacked on mobile).
- **Reliability**: Clear feedback on unanswered questions, submission confirmation, and instant grading out of 29.
