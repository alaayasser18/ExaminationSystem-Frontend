import { mockStudent } from "./studentMock.js";
// ===== API layer: the ONLY file that talks to the backend =====
// Screens use the shapes of the mock data below. In real mode, the functions here
// translate the ASP.NET Core responses (see the backend README) into those shapes.

const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5115").replace(/\/+$/, "");
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

let onSessionExpiredHandler = null;

export function setOnSessionExpired(handler) {
  onSessionExpiredHandler = handler;
}

async function request(path, options = {}) {
  if (USE_MOCK && path.startsWith("/api/student/")) return mockStudent(path, options);
  const { skipAuthCheck, headers, ...fetchOptions } = options;
  let res;
  try {
    res = await fetch(BASE_URL + path, {
      ...fetchOptions,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error(`Unable to reach the server at ${BASE_URL}. Please ensure the backend API is running.`);
  }
  if (res.status === 401 && !skipAuthCheck) {
    onSessionExpiredHandler?.();
    throw new Error("Your session expired, please login again");
  }
  if (!res.ok) {
    let message = "Request failed (" + res.status + ")";
    try {
      // ASP.NET Core returns ProblemDetails: {title, detail, errors}
      const body = await res.json();
      const validation = body.errors ? Object.values(body.errors).flat().join(" ") : "";
      message = body.detail || validation || body.message || body.title || message;
    } catch {
      /* no json body */
    }
    throw new Error(message);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ----- backend adapters -----
// Every backend route starts with the logged-in instructor's ID (saved by App.jsx).
function instructorPath(rest) {
  const stored = sessionStorage.getItem("instructor");
  const instructor = stored ? JSON.parse(stored) : null;
  if (!instructor?.instructorId) {
    throw new Error("Your session expired, please login again");
  }
  return "/api/instructor/" + instructor.instructorId + rest;
}

const toTF = (v) => (v === "True" ? "T" : v === "False" ? "F" : v);
// Screens use numeric choice IDs (TF: 1 = True, 2 = False)
const toChoiceId = (value) => (value === "True" ? 1 : value === "False" ? 2 : Number(value));

function toQuestion(q) {
  return {
    questionId: q.questionId,
    questionText: q.questionText,
    questionType: q.questionType,
    modelAnswer: toTF(q.correctAnswer),
    choices: q.choices.map((c) => ({ choiceId: toChoiceId(c.value), choiceText: c.text })),
  };
}

// The backend expects no choices at all for True/False questions
function toQuestionBody(q) {
  return JSON.stringify({
    questionText: q.questionText,
    questionType: q.questionType,
    correctAnswer: q.modelAnswer,
    choices:
      q.questionType === "MCQ"
        ? q.choices.map((c) => ({ value: String(c.choiceId), text: c.choiceText }))
        : null,
  });
}

// ----- fake data (same shape as the real API) -----
const delay = (v) => new Promise((r) => setTimeout(() => r(v), 300));

const MOCK_INSTRUCTORS = [
  {
    instructorId: 1,
    instructorName: "Ahmed Fathy Hassan",
    departmentName: "Software Engineering",
    branchName: "Smart Village",
    courseIds: [1, 3],
  },
  {
    instructorId: 2,
    instructorName: "Mona Abdelaziz Saleh",
    departmentName: "Software Engineering",
    branchName: "Smart Village",
    courseIds: [3, 2],
  },
];

const MOCK_COURSES = [
  { courseId: 1, courseName: "Python Programming" },
  { courseId: 2, courseName: "Querying Data with Transact-SQL" },
  { courseId: 3, courseName: "C# Programming" },
];

const MOCK_TOPICS = {
  1: [
    "Python Basics and Data Types",
    "Control Flow and Functions",
    "Lists, Tuples, Sets and Dictionaries",
    "Object-Oriented Programming",
    "File Handling and Exceptions",
    "Modules and the Python Standard Library",
  ],
  2: [
    "Introduction to Relational Databases",
    "Querying Data with SELECT",
    "Joins and Subqueries",
    "Data Modification and Constraints",
    "Views, Stored Procedures and Functions",
    "Indexes, Transactions and Security",
  ],
  3: [
    "C# Language Fundamentals",
    "Control Statements and Methods",
    "Arrays, Strings and Collections",
    "Object-Oriented Programming",
    "Exception Handling in C#",
    "LINQ and Delegates",
  ],
};

const MOCK_STUDENTS_BY_COURSE = {
  1: [
    { studentId: 101, studentName: "Adham Barakat Eid", email: "adham.eid@iti.gov.eg" },
    { studentId: 102, studentName: "Ahmed Mohamed Saad", email: "ahmed.saad@iti.gov.eg" },
    { studentId: 103, studentName: "Ali Sayed Metwally", email: "ali.metwally@iti.gov.eg" },
    { studentId: 104, studentName: "Dina Mansour Eid", email: "dina.eid@iti.gov.eg" },
    { studentId: 105, studentName: "Hana Fawzy Kamel", email: "hana.kamel@iti.gov.eg" },
    { studentId: 106, studentName: "Karim Gamal Zaki", email: "karim.zaki@iti.gov.eg" },
    { studentId: 107, studentName: "Nour Saad Ali", email: "nour.ali@iti.gov.eg" },
    { studentId: 108, studentName: "Omar Hassan Fathy", email: "omar.fathy@iti.gov.eg" },
    { studentId: 109, studentName: "Salma Tarek Nabil", email: "salma.nabil@iti.gov.eg" },
    { studentId: 110, studentName: "Youssef Adel Ibrahim", email: "youssef.ibrahim@iti.gov.eg" },
  ],
  2: [
    { studentId: 201, studentName: "Aya Mahmoud Samir", email: "aya.samir@iti.gov.eg" },
    { studentId: 202, studentName: "Bassem Khaled Lotfy", email: "bassem.lotfy@iti.gov.eg" },
    { studentId: 203, studentName: "Farah Sherif Reda", email: "farah.reda@iti.gov.eg" },
    { studentId: 204, studentName: "Hossam El-Din Tariq", email: "hossam.tariq@iti.gov.eg" },
    { studentId: 205, studentName: "Mariam Magdy Tawfik", email: "mariam.tawfik@iti.gov.eg" },
    { studentId: 206, studentName: "Mostafa Amr Fouad", email: "mostafa.fouad@iti.gov.eg" },
    { studentId: 207, studentName: "Nada Hesham Mansour", email: "nada.mansour@iti.gov.eg" },
    { studentId: 208, studentName: "Ziad Wael Ezzat", email: "ziad.ezzat@iti.gov.eg" },
  ],
  3: [
    { studentId: 301, studentName: "Amira Ashraf Wahba", email: "amira.wahba@iti.gov.eg" },
    { studentId: 302, studentName: "Khaled Nader Gaber", email: "khaled.gaber@iti.gov.eg" },
    { studentId: 303, studentName: "Laila Essam Ragab", email: "laila.ragab@iti.gov.eg" },
    { studentId: 304, studentName: "Mazen Emad Shaker", email: "mazen.shaker@iti.gov.eg" },
    { studentId: 305, studentName: "Nourhan Yasser Shawky", email: "nourhan.shawky@iti.gov.eg" },
    { studentId: 306, studentName: "Rami Hany El-Masry", email: "rami.elmasry@iti.gov.eg" },
    { studentId: 307, studentName: "Sara Mamdouh Badr", email: "sara.badr@iti.gov.eg" },
    { studentId: 308, studentName: "Tarek Sameh Sobhy", email: "tarek.sobhy@iti.gov.eg" },
  ],
};

// ----- question pools & mock bank -----
const POOLS = {
  1: {
    mcq: [
      ["Which function displays output on the screen in Python 3?", ["print()", "echo()", "write()", "display()"], 1],
      ["Which symbol starts a single-line comment in Python?", ["//", "#", "--", "/*"], 2],
      ["What is the data type of the value 3.14 in Python?", ["int", "decimal", "float", "double"], 3],
      ["What is the result of 7 // 2 in Python?", ["3.5", "4", "2", "3"], 4],
      ["What is the result of 2 ** 3 in Python?", ["8", "6", "5", "9"], 1],
      ["What does the expression 10 % 3 return?", ["3", "1", "0", "3.33"], 2],
      ["Which keyword is used to define a function in Python?", ["function", "func", "def", "define"], 3],
      ["Which data type does the input() function always return?", ["int", "float", "bool", "str"], 4],
      ["What is the type of the value [] in Python?", ["list", "tuple", "dict", "set"], 1],
      ["Which of the following Python types is immutable?", ["list", "tuple", "dict", "set"], 2],
    ],
    tf: [
      ["Python is an interpreted, high-level programming language.", "T"],
      ["Python uses curly braces to define code blocks.", "F"],
      ["Variable names in Python are case-sensitive.", "T"],
      ["A tuple can be modified after it is created.", "F"],
      ["A Python list can contain items of different data types.", "T"],
      ["Python requires you to declare the type of a variable before using it.", "F"],
    ],
  },
  2: {
    mcq: [
      ["Which language is used to query and manage relational databases?", ["SQL", "HTML", "CSS", "JSON"], 1],
      ["What uniquely identifies each row in a table?", ["Foreign key", "Primary key", "Default constraint", "Index name"], 2],
      ["What is a foreign key?", ["A column that accepts only unique values", "An encrypted column", "A column that references the primary key of another table", "A computed column"], 3],
      ["Which normal form removes partial dependencies?", ["First normal form", "Third normal form", "Zero normal form", "Second normal form"], 4],
      ["Which type of relationship requires a junction (linking) table?", ["Many-to-many", "One-to-one", "One-to-many", "Zero-to-one"], 1],
      ["In SQL Server, what is a schema?", ["A backup file", "A container that groups database objects", "A type of index", "A stored procedure"], 2],
      ["Which Microsoft tool provides a graphical interface to manage SQL Server?", ["Windows Task Scheduler", "Event Viewer", "SQL Server Management Studio", "Microsoft Word"], 3],
      ["Which data type is best for storing whole numbers?", ["VARCHAR", "DATETIME", "BIT", "INT"], 4],
      ["Which data type stores variable-length Unicode text?", ["NVARCHAR", "VARCHAR", "CHAR", "BIT"], 1],
      ["Which constraint guarantees that all values in a column are different?", ["CHECK", "UNIQUE", "DEFAULT", "NOT NULL"], 2],
    ],
    tf: [
      ["A table can have only one primary key.", "T"],
      ["A primary key column can contain NULL values.", "F"],
      ["A foreign key value must match an existing key value in the referenced table or be NULL.", "T"],
      ["The WHERE clause can contain aggregate functions directly, such as WHERE COUNT(*) > 5.", "F"],
      ["UNION ALL removes duplicate rows from the combined result.", "F"],
      ["SELECT DISTINCT returns only unique rows.", "T"],
    ],
  },
  3: {
    mcq: [
      ["Which company developed the C# programming language?", ["Microsoft", "Oracle", "Google", "Apple"], 1],
      ["Which keyword declares a 32-bit integer variable in C#?", ["integer", "int", "number", "long"], 2],
      ["Which data type stores the values true and false in C#?", ["boolean", "bit", "bool", "flag"], 3],
      ["Which data type is recommended for money values that need high decimal precision?", ["float", "double", "int", "decimal"], 4],
      ["What is the entry point method of a C# console application?", ["Main", "Start", "Run", "Init"], 1],
      ["Which statement prints a line of text to the console in C#?", ["System.out.println()", "Console.WriteLine()", "print()", "echo()"], 2],
      ["Which method reads a full line of text typed by the user in the console?", ["Console.Input()", "Console.GetText()", "Console.ReadLine()", "Console.Scan()"], 3],
      ["Which keyword declares a constant in C#?", ["final", "constant", "let", "const"], 4],
      ["What is the result of 7 / 2 when both operands are of type int?", ["3", "3.5", "4", "3.0"], 1],
      ["Which keyword lets the compiler infer the type of a local variable from its initial value?", ["auto", "var", "let", "def"], 2],
    ],
    tf: [
      ["C# is a statically typed language.", "T"],
      ["C# is a case-sensitive language.", "T"],
      ["A C# class can inherit directly from more than one class.", "F"],
      ["A C# class can implement multiple interfaces.", "T"],
      ["In C#, string is a reference type.", "T"],
      ["Structs in C# are value types.", "T"],
    ],
  },
};

const MOCK_BANK = {};
let nextQuestionId = 9000;

function bankOf(courseId) {
  if (!MOCK_BANK[courseId]) {
    const pool = POOLS[courseId];
    MOCK_BANK[courseId] = [
      ...pool.mcq.map(([t, opts, ans], i) => ({
        questionId: courseId * 1000 + i,
        questionText: t,
        questionType: "MCQ",
        modelAnswer: String(ans),
        choices: opts.map((c, k) => ({ choiceId: k + 1, choiceText: c })),
      })),
      ...pool.tf.map(([t, ans], i) => ({
        questionId: courseId * 1000 + 50 + i,
        questionText: t,
        questionType: "TF",
        modelAnswer: ans,
        choices: [
          { choiceId: 1, choiceText: "True" },
          { choiceId: 2, choiceText: "False" },
        ],
      })),
    ];
  }
  return MOCK_BANK[courseId];
}

function defaultExamQuestionIds(courseId, tfCount, mcqCount) {
  const bank = bankOf(courseId);
  const tfs = bank.filter((q) => q.questionType === "TF").slice(0, tfCount).map((q) => q.questionId);
  const mcqs = bank.filter((q) => q.questionType === "MCQ").slice(0, mcqCount).map((q) => q.questionId);
  return [...tfs, ...mcqs];
}

const MOCK_EXAMS = [
  {
    examId: 1,
    courseId: 1,
    title: "Python Programming - Midterm",
    examDate: "2026-12-10",
    duration: 60,
    questionIds: defaultExamQuestionIds(1, 4, 6),
  },
  {
    examId: 2,
    courseId: 1,
    title: "Python Programming - Practice Quiz",
    examDate: "2026-12-12",
    duration: 30,
    questionIds: defaultExamQuestionIds(1, 2, 3),
  },
  {
    examId: 3,
    courseId: 2,
    title: "Querying Data with Transact-SQL - Midterm",
    examDate: "2026-12-09",
    duration: 60,
    questionIds: defaultExamQuestionIds(2, 4, 6),
  },
  {
    examId: 4,
    courseId: 3,
    title: "C# Programming - Midterm",
    examDate: "2026-12-11",
    duration: 60,
    questionIds: defaultExamQuestionIds(3, 4, 6),
  },
];
let nextExamId = 100;

// Key: `${examId}-${studentId}`
const MOCK_ATTEMPTS = {
  // Course 1, Exam 1 (9 attempts -> 8 graded + 1 pending correction; student 106 not taken)
  "1-101": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:41:00", score: 94, wrongIndices: [2], blankIndices: [] },
  "1-102": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:52:00", score: 60, wrongIndices: [2, 4, 5], blankIndices: [7] },
  "1-103": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:55:00", score: 59, wrongIndices: [2, 3, 6, 7], blankIndices: [4] },
  "1-104": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:48:00", score: null, wrongIndices: [2, 5], blankIndices: [7] },
  "1-105": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:39:00", score: 85, wrongIndices: [2, 7], blankIndices: [] },
  "1-107": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:44:00", score: 72, wrongIndices: [2, 4, 7], blankIndices: [] },
  "1-108": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:58:00", score: 45, wrongIndices: [1, 2, 3, 4, 5], blankIndices: [7] },
  "1-109": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:36:00", score: 88, wrongIndices: [7], blankIndices: [] },
  "1-110": { startTime: "2026-12-10T10:00:00", submitTime: "2026-12-10T10:49:00", score: 67, wrongIndices: [2, 6, 7], blankIndices: [] },

  // Course 2, Exam 3 (6 attempts -> 5 graded + 1 pending)
  "3-201": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:42:00", score: 90, wrongIndices: [2], blankIndices: [] },
  "3-202": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:50:00", score: 60, wrongIndices: [1, 2, 5], blankIndices: [7] },
  "3-203": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:54:00", score: 50, wrongIndices: [1, 2, 4, 6, 7], blankIndices: [] },
  "3-204": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:47:00", score: null, wrongIndices: [2, 7], blankIndices: [] },
  "3-205": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:40:00", score: 80, wrongIndices: [2, 7], blankIndices: [] },
  "3-206": { startTime: "2026-12-09T09:00:00", submitTime: "2026-12-09T09:45:00", score: 70, wrongIndices: [2, 3, 7], blankIndices: [] },
  // Course 3, Exam 4 has 0 attempts initially so it can be edited/deleted immediately
};

function examAttemptsCount(examId) {
  return Object.keys(MOCK_ATTEMPTS).filter((k) => k.startsWith(examId + "-")).length;
}

function isQuestionUsed(courseId, questionId) {
  return MOCK_EXAMS.some((e) => e.courseId === courseId && e.questionIds.includes(questionId));
}

function resolveExamQuestions(exam) {
  const bank = bankOf(exam.courseId);
  return exam.questionIds.map((id) => bank.find((q) => q.questionId === id)).filter(Boolean);
}

function buildStudentAnswerRows(exam, studentId) {
  const qs = resolveExamQuestions(exam);
  const attempt = MOCK_ATTEMPTS[exam.examId + "-" + studentId];
  const wrongSet = new Set(attempt?.wrongIndices || []);
  const blankSet = new Set(attempt?.blankIndices || []);
  const pending = attempt && attempt.score === null;

  return qs.map((q, idx) => {
    if (blankSet.has(idx)) {
      return { ...q, studentAnswer: null, grade: pending ? null : 0 };
    }
    if (wrongSet.has(idx)) {
      const other =
        q.questionType === "TF"
          ? q.modelAnswer === "T"
            ? "F"
            : "T"
          : String(q.modelAnswer === "1" ? 2 : 1);
      return { ...q, studentAnswer: other, grade: pending ? null : 0 };
    }
    return { ...q, studentAnswer: q.modelAnswer, grade: pending ? null : 1 };
  });
}

// ----- Exported API functions -----

export async function login(instructorId, name) {
  if (USE_MOCK) {
    const ins = MOCK_INSTRUCTORS.find(
      (i) => i.instructorId === Number(instructorId) && i.instructorName.toLowerCase() === name.trim().toLowerCase()
    );
    if (!ins) {
      await delay();
      throw new Error("Instructor not found or the name does not match the ID.");
    }
    return delay({
      instructorId: ins.instructorId,
      instructorName: ins.instructorName,
      departmentName: ins.departmentName,
      branchName: ins.branchName,
    });
  }
  return request("/api/instructor/login", {
    method: "POST",
    skipAuthCheck: true,
    body: JSON.stringify({ instructorId: Number(instructorId), instructorName: name.trim() }),
  });
}

export async function getCourses(instructorId) {
  if (USE_MOCK) {
    const ins = MOCK_INSTRUCTORS.find((i) => i.instructorId === instructorId);
    const list = MOCK_COURSES.filter((c) => ins && ins.courseIds.includes(c.courseId)).map((c) => ({
      ...c,
      studentsCount: (MOCK_STUDENTS_BY_COURSE[c.courseId] || []).length,
    }));
    return delay(list);
  }
  const list = await request("/api/instructor/" + instructorId + "/courses");
  return list.map((c) => ({ ...c, studentsCount: c.numberOfStudents }));
}

export async function getTopics(courseId) {
  if (USE_MOCK) {
    return delay((MOCK_TOPICS[courseId] || []).map((t, i) => ({ topicId: courseId * 100 + i, topicName: t })));
  }
  return (await request(instructorPath("/courses/" + courseId + "/topics"))).topics;
}

export async function getCourseStudents(instructorId, courseId, preloadedExams) {
  if (USE_MOCK) {
    const students = MOCK_STUDENTS_BY_COURSE[courseId] || [];
    const exams = MOCK_EXAMS.filter((e) => e.courseId === courseId);
    const rows = [];
    for (const exam of exams) {
      for (const s of students) {
        const attempt = MOCK_ATTEMPTS[exam.examId + "-" + s.studentId];
        rows.push({
          studentId: s.studentId,
          studentName: s.studentName,
          email: s.email,
          examId: exam.examId,
          examTitle: exam.title,
          startTime: attempt ? attempt.startTime : null,
          submitTime: attempt ? attempt.submitTime : null,
          score: attempt ? attempt.score : null,
        });
      }
    }
    return delay(rows);
  }
  // Without ?examId the backend returns only each student's latest attempt,
  // so ask once per exam to get one row per (student, exam).
  const url = "/api/instructor/" + instructorId + "/courses/" + courseId + "/students";
  const exams = preloadedExams ?? (await getExams(instructorId, courseId));
  if (exams.length === 0) return (await request(url)).students;
  const pages = await Promise.all(exams.map((e) => request(url + "?examId=" + e.examId)));
  return pages.flatMap((page, i) =>
    page.students.map((s) => ({ ...s, examId: exams[i].examId, examTitle: exams[i].title }))
  );
}

export async function getExams(instructorId, courseId) {
  if (USE_MOCK) {
    const list = MOCK_EXAMS.filter((e) => e.courseId === courseId).map((e) => ({
      examId: e.examId,
      title: e.title,
      examDate: e.examDate,
      duration: e.duration,
      attemptsCount: examAttemptsCount(e.examId),
    }));
    return delay(list);
  }
  const data = await request("/api/instructor/" + instructorId + "/courses/" + courseId + "/exams");
  return data.exams.map((e) => ({ ...e, examDate: e.examDate.slice(0, 10) }));
}

export async function getExamQuestions(examId) {
  if (USE_MOCK) {
    const exam = MOCK_EXAMS.find((e) => e.examId === examId);
    if (!exam) {
      await delay();
      throw new Error("Exam not found.");
    }
    return delay(resolveExamQuestions(exam));
  }
  const data = await request(instructorPath("/exams/" + examId + "/questions"));
  return data.questions.map(toQuestion);
}

export async function getExamStats(examId) {
  if (USE_MOCK) {
    const exam = MOCK_EXAMS.find((e) => e.examId === examId);
    if (!exam) {
      await delay();
      throw new Error("Exam not found.");
    }
    const qs = resolveExamQuestions(exam);
    const attemptKeys = Object.keys(MOCK_ATTEMPTS).filter((k) => k.startsWith(examId + "-"));
    const studentIds = attemptKeys.map((k) => Number(k.split("-")[1]));
    const stats = qs.map((q, idx) => {
      let answeredCount = 0;
      let correctCount = 0;
      for (const sid of studentIds) {
        const attempt = MOCK_ATTEMPTS[examId + "-" + sid];
        if (!attempt) continue;
        const isBlank = attempt.blankIndices.includes(idx);
        const isWrong = attempt.wrongIndices.includes(idx);
        if (!isBlank) {
          answeredCount += 1;
          if (!isWrong) correctCount += 1;
        }
      }
      return { questionId: q.questionId, answeredCount, correctCount };
    });
    return delay(stats);
  }
  // Stats come with the exam questions; percentages are over graded attempts
  const data = await request(instructorPath("/exams/" + examId + "/questions"));
  return data.questions.map((q) => ({
    questionId: q.questionId,
    answeredCount: q.gradedAttemptsCount,
    correctCount: q.correctAnswersCount,
  }));
}

export async function getStudentAnswers(examId, studentId) {
  if (USE_MOCK) {
    const exam = MOCK_EXAMS.find((e) => e.examId === examId);
    if (!exam) {
      await delay();
      throw new Error("Exam not found.");
    }
    return delay(buildStudentAnswerRows(exam, studentId));
  }
  const data = await request(instructorPath("/exams/" + examId + "/students/" + studentId + "/answers"));
  return data.questions.map((q) => ({
    ...toQuestion(q),
    studentAnswer: toTF(q.studentAnswer),
    grade: q.isCorrect ? 1 : 0,
  }));
}

export async function correctStudentExam(examId, studentId) {
  if (USE_MOCK) {
    const exam = MOCK_EXAMS.find((e) => e.examId === examId);
    const attempt = MOCK_ATTEMPTS[examId + "-" + studentId];
    if (!exam || !attempt) {
      await delay();
      throw new Error("Student attempt not found.");
    }
    const qs = resolveExamQuestions(exam);
    const total = qs.length || 1;
    const wrongOrBlank = new Set([...attempt.wrongIndices, ...attempt.blankIndices]).size;
    const correct = Math.max(0, total - wrongOrBlank);
    const score = Math.round((correct / total) * 100);
    attempt.score = score;
    return delay({ score });
  }
  return request(studentPath(studentId, `/exams/${examId}/correct`), { method: "POST" });
}

function pickRandom(items, count) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export async function generateExam(courseId, { title, duration, tfCount, mcqCount }) {
  if (USE_MOCK) {
    const tf = Number(tfCount);
    const mcq = Number(mcqCount);
    const bank = bankOf(courseId);
    const tfs = bank.filter((q) => q.questionType === "TF");
    const mcqs = bank.filter((q) => q.questionType === "MCQ");
    if (tf + mcq <= 0) {
      await delay();
      throw new Error("Choose at least one question.");
    }
    if (tf > tfs.length || mcq > mcqs.length) {
      await delay();
      throw new Error("Not enough questions in the bank: " + tfs.length + " True/False and " + mcqs.length + " MCQ available.");
    }
    const course = MOCK_COURSES.find((c) => c.courseId === courseId);
    const picked = [...pickRandom(tfs, tf), ...pickRandom(mcqs, mcq)].map((q) => q.questionId);
    const exam = {
      examId: nextExamId++,
      courseId,
      title: (title || "").trim() || course.courseName + " - Exam",
      examDate: new Date().toISOString().slice(0, 10),
      duration: Number(duration) || 60,
      questionIds: picked,
    };
    MOCK_EXAMS.push(exam);
    return delay({
      examId: exam.examId,
      title: exam.title,
      examDate: exam.examDate,
      duration: exam.duration,
      attemptsCount: 0,
    });
  }
  return request(instructorPath("/courses/" + courseId + "/exams"), {
    method: "POST",
    body: JSON.stringify({
      title: (title || "").trim(),
      duration: Number(duration),
      tfCount: Number(tfCount),
      mcqCount: Number(mcqCount),
    }),
  });
}

export async function updateExam(examId, { title, duration }) {
  if (USE_MOCK) {
    const exam = MOCK_EXAMS.find((e) => e.examId === examId);
    if (!exam) {
      await delay();
      throw new Error("Exam not found.");
    }
    if (examAttemptsCount(examId) > 0) {
      await delay();
      throw new Error("A student already started this exam, so it cannot be edited.");
    }
    if (!String(title || "").trim()) {
      await delay();
      throw new Error("Exam title is required.");
    }
    if (Number(duration) < 1) {
      await delay();
      throw new Error("Duration must be at least 1 minute.");
    }
    exam.title = title.trim();
    exam.duration = Number(duration);
    return delay({
      examId: exam.examId,
      title: exam.title,
      examDate: exam.examDate,
      duration: exam.duration,
      attemptsCount: 0,
    });
  }
  return request(instructorPath("/exams/" + examId), {
    method: "PUT",
    body: JSON.stringify({ title: title.trim(), duration: Number(duration) }),
  });
}

export async function deleteExam(examId) {
  if (USE_MOCK) {
    const idx = MOCK_EXAMS.findIndex((e) => e.examId === examId);
    if (idx === -1) {
      await delay();
      throw new Error("Exam not found.");
    }
    if (examAttemptsCount(examId) > 0) {
      await delay();
      throw new Error("A student already started this exam, so it cannot be deleted.");
    }
    MOCK_EXAMS.splice(idx, 1);
    return delay(null);
  }
  return request(instructorPath("/exams/" + examId), { method: "DELETE" });
}

// ----- question bank -----
export async function getQuestions(courseId) {
  if (USE_MOCK) {
    return delay(
      bankOf(courseId).map((q) => ({
        ...q,
        usedInExam: isQuestionUsed(courseId, q.questionId),
      }))
    );
  }
  const data = await request(instructorPath("/courses/" + courseId + "/questions"));
  return data.questions.map((q) => ({ ...toQuestion(q), usedInExam: q.isUsedInExam }));
}

export async function saveQuestion(courseId, q) {
  if (USE_MOCK) {
    const list = bankOf(courseId);
    const body = {
      questionText: q.questionText,
      questionType: q.questionType,
      modelAnswer: q.modelAnswer,
      choices: q.choices,
    };
    if (q.questionId) {
      const i = list.findIndex((x) => x.questionId === q.questionId);
      if (i === -1) {
        await delay();
        throw new Error("Question not found.");
      }
      if (isQuestionUsed(courseId, q.questionId)) {
        await delay();
        throw new Error("Cannot edit this question because it is used in an exam.");
      }
      list[i] = { ...list[i], ...body };
      return delay({ ...list[i], usedInExam: false });
    }
    const created = { ...body, questionId: nextQuestionId++ };
    list.push(created);
    return delay({ ...created, usedInExam: false });
  }
  const body = toQuestionBody(q);
  return q.questionId
    ? request(instructorPath("/questions/" + q.questionId), { method: "PUT", body })
    : request(instructorPath("/courses/" + courseId + "/questions"), { method: "POST", body });
}

export async function deleteQuestion(courseId, questionId) {
  if (USE_MOCK) {
    const list = bankOf(courseId);
    const i = list.findIndex((x) => x.questionId === questionId);
    if (i === -1) {
      await delay();
      throw new Error("Question not found.");
    }
    if (isQuestionUsed(courseId, questionId)) {
      await delay();
      throw new Error("Cannot delete this question because it is used in an exam.");
    }
    list.splice(i, 1);
    return delay(null);
  }
  return request(instructorPath("/questions/" + questionId), { method: "DELETE" });
}

// ----- student portal (mock data lives in studentMock.js) -----
const post = (body) => ({ method: "POST", body: JSON.stringify(body) });
const studentPath = (id, rest) => "/api/student/" + id + rest;

export const studentLogin = (studentId, name) =>
  request("/api/student/login", {
    ...post({ studentId: Number(studentId), studentName: name.trim() }),
    skipAuthCheck: true,
  });

export const getStudentProfile = (id) => request(studentPath(id, "/profile"));

export async function getStudentCourses(id) {
  const data = await request(studentPath(id, "/courses"));
  const courses = Array.isArray(data) ? data : data.courses;
  return Promise.all(
    courses.map(async (c) => {
      const [exams, topics] = await Promise.all([
        request(studentPath(id, "/courses/" + c.courseId + "/exams")),
        request(studentPath(id, "/courses/" + c.courseId + "/topics")),
      ]);
      return { ...c, exams: exams.exams, topics: topics.topics };
    })
  );
}

export const startExam = (id, examId) =>
  request(studentPath(id, `/exams/${examId}/start`), { method: "POST" });

// answer = null clears it
export const saveAnswer = (id, examId, questionId, answer) =>
  request(studentPath(id, `/exams/${examId}/answers/${questionId}`), {
    method: "PUT",
    body: JSON.stringify({ studentAnswer: answer }),
  });

export const submitExam = (id, examId, answers) =>
  request(studentPath(id, `/exams/${examId}/submit`), post({ answers }));

export const getExamResult = (id, examId) => request(studentPath(id, `/exams/${examId}/result`));
