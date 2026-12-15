// Demo data for the student portal (VITE_USE_MOCK=true). Lives in memory: a page refresh resets it.
const NAME = "Adham Barakat Eid";
const mcq = (id, text, options, correct) => ({
  questionId: id, questionText: text, questionType: "MCQ", correct,
  choices: options.map((t, i) => ({ value: String(i + 1), text: t })),
});
const tf = (id, text, correct) => ({
  questionId: id, questionText: text, questionType: "TF", correct,
  choices: ["True", "False"].map((v) => ({ value: v, text: v })),
});
const questions = [
  mcq(1, "Which SQL clause filters grouped rows?", ["WHERE", "HAVING", "ORDER BY", "GROUP BY"], "2"),
  tf(2, "A primary key can contain NULL values.", "False"),
  mcq(3, "Which normal form removes partial dependencies?", ["1NF", "2NF", "3NF", "BCNF"], "2"),
  tf(4, "A view stores its own copy of the data by default.", "False"),
];
const exam = (examId, courseId, title, duration) => ({ examId, courseId, title, duration, answers: {}, start: null, score: null });
const exams = [exam(1, 1, "Database Midterm", 30), exam(2, 1, "Database Quiz", 10), exam(3, 2, "OOP Quiz", 15)];
// one exam already corrected, so the result page can be tried directly
Object.assign(exams[1], { start: Date.now() - 864e5, score: 75, answers: { 1: "2", 2: "False", 3: "3", 4: "False" } });

const courses = [
  { courseId: 1, courseName: "Database Fundamentals", topics: ["SQL", "Normalization"] },
  { courseId: 2, courseName: "OOP with C#", topics: ["Classes", "Inheritance"] },
];
const passText = (score) => (score >= 60 ? "Pass" : "Fail");
const correctCount = (e) => questions.filter((q) => e.answers[q.questionId] === q.correct).length;
const secondsLeft = (e) => Math.max(0, Math.ceil((e.start + e.duration * 60000 - Date.now()) / 1000));

export async function mockStudent(path, { method = "GET", body } = {}) {
  const data = body ? JSON.parse(body) : {};
  if (path.endsWith("/login")) {
    if (data.studentId !== 101 || data.studentName.toLowerCase() !== NAME.toLowerCase()) {
      throw new Error("Demo student: ID 101, name " + NAME);
    }
    return { studentId: 101, studentName: NAME };
  }
  if (path.endsWith("/profile")) {
    const done = exams.filter((e) => e.score !== null);
    return {
      departmentName: "Software Development", branchName: "Smart Village",
      enrolledCoursesCount: courses.length,
      totalExamsTaken: exams.filter((e) => e.start).length,
      completedExamsCount: done.length,
      averageScore: done.length ? Math.round(done.reduce((s, e) => s + e.score, 0) / done.length) : null,
    };
  }
  if (path.endsWith("/courses")) return courses.map(({ topics, ...c }) => c);

  const courseId = Number(path.match(/courses\/(\d+)/)?.[1]);
  if (path.endsWith("/topics")) {
    const { topics } = courses.find((c) => c.courseId === courseId);
    return { topics: topics.map((topicName, topicId) => ({ topicId, topicName })) };
  }
  if (courseId) {
    return {
      exams: exams.filter((e) => e.courseId === courseId).map((e) => {
        const done = e.score !== null;
        const open = !done && e.start && secondsLeft(e) > 0;
        return {
          examId: e.examId, title: e.title, duration: e.duration,
          examDate: new Date().toISOString(), questionsCount: questions.length,
          status: done ? "Completed" : !e.start ? "NotStarted" : open ? "InProgress" : "Expired",
          score: e.score, result: done ? passText(e.score) : null,
          canStart: !e.start, canResume: !!open, canViewResult: done,
        };
      }),
    };
  }

  const e = exams.find((x) => x.examId === Number(path.match(/exams\/(\d+)/)[1]));
  if (path.endsWith("/start")) {
    e.start ??= Date.now();
    return {
      studentId: 101, examId: e.examId, title: e.title, remainingSeconds: secondsLeft(e),
      questions: questions.map(({ correct, ...q }, i) => ({ ...q, questionNumber: i + 1, savedAnswer: e.answers[q.questionId] ?? null })),
    };
  }
  if (method === "PUT") {
    e.answers[Number(path.split("/").pop())] = data.studentAnswer;
    return {};
  }
  if (path.endsWith("/submit")) {
    data.answers.forEach((a) => (e.answers[a.questionId] = a.studentAnswer));
    e.score = Math.round((correctCount(e) / questions.length) * 100);
    return {};
  }
  return {
    examTitle: e.title, score: e.score, passMark: 60, passed: e.score >= 60, result: passText(e.score),
    correctAnswers: correctCount(e), totalQuestions: questions.length,
    questions: questions.map((q, i) => ({
      questionId: q.questionId, questionNumber: i + 1, questionText: q.questionText,
      studentAnswer: e.answers[q.questionId] ?? null,
      choices: q.choices.map((c) => ({ ...c, isCorrect: c.value === q.correct, isSelected: c.value === e.answers[q.questionId] })),
    })),
  };
}
