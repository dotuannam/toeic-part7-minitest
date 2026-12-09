# Feature Specification: TOEIC Part 7 Mini Test Web App

## Overview
A static web application hosted on GitHub Pages for students to complete a 29-question TOEIC Part 7 Reading Mini Test (Questions 147–175), with automatic grading, detailed answer review, and a passcode-protected Admin tab (bảo mật xác thực qua máy chủ) to view student results.

## Functional Requirements
1. **Student Name Entry**:
   - Upon opening the page, students must enter their full name (`Họ và tên`) before starting the test.
   - Display the student's name in the test header once started.
2. **Test Tab (`Làm bài`)**:
   - Contains all 10 reading passages and all 29 multiple-choice questions (147–175) with options (A), (B), (C), (D).
   - Progress indicator showing answered count out of 29.
   - Submit button (`Nộp bài`) that grades the test against the official answer key.
   - Displays total score clearly as `X / 29` (plus percentage), and marks each question as correct/incorrect while showing the correct answer.
3. **Result Persistence & Cloud Sync**:
   - Saves `{ id, name, score, total: 29, answers, timestamp }` to `localStorage` immediately.
   - Also sends the result to a configurable Google Apps Script Web App URL (Google Sheets) so the teacher can view submissions from any device.
4. **Admin Tab (`Admin`)**:
   - Protected by passcode bảo mật xác thực qua máy chủ.
   - Lists all submitted student results (Name, Score `/ 29`, Percentage, Submission Time, Source).
   - Includes search/filter, CSV export, cloud sync refresh, and a setup panel to configure/test the Google Apps Script Web App URL.
5. **Deployment**:
   - Deployed to GitHub Pages under a public GitHub repository.
