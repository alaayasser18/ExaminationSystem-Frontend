# ITI Examination System - Instructor Front-End (React + Vite)

React 18 + Vite instructor portal for the ITI Examination System (University Database Project, Egypt).

## Quick Start

```bash
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## Switching Between Mock Mode and Real Backend

Configure `.env` (copied from `.env.example`):

- **Mock mode (`VITE_USE_MOCK=true`)**: Works standalone with in-memory fake data (no backend required).
  - Demo instructor login: ID `1`, Name `Ahmed Fathy Hassan` (or ID `2`, Name `Mona Abdelaziz Saleh`).
- **Real backend (`VITE_USE_MOCK=false`)**: Calls the ASP.NET Core backend at `VITE_API_URL` (default `http://localhost:5000`). The backend must allow CORS for `http://localhost:5173`.

## Configuration (`src/config.js`)

- `PASS_MARK = 60` (percent) — used across pass/fail badges, course summary cards, score distribution bars, student filters, and CSV export.
- `QUESTIONS_PAGE_SIZE = 10` — pagination page size for the Question Bank.
- `DEFAULT_EXAM_DURATION = 60`, `DEFAULT_TF_COUNT = 4`, `DEFAULT_MCQ_COUNT = 6`, `TOTAL_EXAM_POINTS = 100`, `HARD_QUESTION_THRESHOLD = 40`.

## API Contract (`src/api.js`)

All endpoints exchange JSON. Non-2xx responses should return `{ "message": "..." }`. Any HTTP `401` response triggers `onSessionExpired`, logs the instructor out, and displays `"Your session expired, please login again"` on the login screen.

| Method | Endpoint | Request Body | Response |
| --- | --- | --- | --- |
| `POST` | `/api/instructor/login` | `{ instructorId, name }` | `{ instructorId, instructorName, departmentName, branchName }` |
| `GET` | `/api/instructor/{id}/courses` | — | `[{ courseId, courseName, studentsCount }]` |
| `GET` | `/api/course/{id}/topics` | — | `[{ topicId, topicName }]` |
| `GET` | `/api/instructor/{id}/courses/{courseId}/students` | — | `[{ studentId, studentName, email, examId, examTitle, startTime, submitTime, score }]` |
| `GET` | `/api/instructor/{id}/courses/{courseId}/exams` | — | `[{ examId, title, examDate, duration, attemptsCount }]` |
| `POST` | `/api/exam/generate` | `{ courseId, title, duration, tfCount, mcqCount }` | `{ examId, title, examDate, duration, attemptsCount }` |
| `PUT` | `/api/exam/{examId}` | `{ title, duration }` | `{ examId, title, examDate, duration, attemptsCount }` (rejected if `attemptsCount > 0`) |
| `DELETE` | `/api/exam/{examId}` | — | `204` / empty (rejected if `attemptsCount > 0`) |
| `GET` | `/api/exam/{examId}/questions` | — | `[{ questionId, questionText, questionType, modelAnswer, choices: [{ choiceId, choiceText }] }]` |
| `GET` | `/api/exam/{examId}/students/{studentId}/answers` | — | Same as exam questions + `{ studentAnswer, grade }` |
| `GET` | `/api/exam/{examId}/stats` | — | `[{ questionId, answeredCount, correctCount }]` |
| `POST` | `/api/exam/{examId}/students/{studentId}/correct` | — | `{ score }` |
| `GET` | `/api/course/{id}/questions` | — | `[{ questionId, questionText, questionType, modelAnswer, choices, usedInExam }]` |
| `POST` | `/api/course/{id}/questions` | `{ questionText, questionType, modelAnswer, choices }` | Saved question |
| `PUT` | `/api/question/{id}` | `{ questionText, questionType, modelAnswer, choices }` | Saved question (rejected if `usedInExam`) |
| `DELETE` | `/api/question/{id}` | — | `204` / empty (rejected if `usedInExam`) |

## Project Files

- `src/config.js` — Shared constants (`PASS_MARK`, `QUESTIONS_PAGE_SIZE`, defaults)
- `src/api.js` — Backend fetch layer, 401 session-expired hook, and mock implementation
- `src/App.jsx` — Session storage auth state and 401 expiry redirect
- `src/Login.jsx` — Instructor ID + name login screen
- `src/Dashboard.jsx` — Course selector, tabs, loading/error/retry banners
- `src/StudentsTab.jsx` — Course summary cards, CSS score distribution, filter/search/sort, Correct action, CSV export
- `src/ExamsTab.jsx` — Exam list (with used-exam lock), edit/delete, and random exam generator
- `src/Questions.jsx` — Course question bank with counts, search, type filter, pagination, and add/edit/delete
- `src/ExamPaper.jsx` — Exam paper with question difficulty stats (`Hard` under 40%) and student answer review
- `src/styles.css` — Responsive plain CSS styles

## Student Portal

Use the toggle on the login screen.

Demo without a backend: set `VITE_USE_MOCK=true` in `.env`, then sign in with ID `101`, name `Adham Barakat Eid`.

With the real backend (`VITE_USE_MOCK=false`):

1. Run the backend with its `http` profile (`http://localhost:5115`); its Swagger is at `/swagger/index.html`.
2. Set `VITE_API_URL` in `.env` if your backend URL differs.
3. Run `npm run dev` on port 5173 (the only origin the backend's CORS allows).
