import { useEffect, useState } from "react";
import { setOnSessionExpired } from "./api.js";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import StudentDashboard from "./StudentDashboard.jsx";

function saved(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function clearSession() {
  sessionStorage.removeItem("instructor");
  sessionStorage.removeItem("student");
}

export default function App() {
  // keep the logged-in user after page refresh
  const [instructor, setInstructor] = useState(() => saved("instructor"));
  const [student, setStudent] = useState(() => saved("student"));
  const [sessionMessage, setSessionMessage] = useState("");

  const reset = (message = "") => {
    clearSession();
    setInstructor(null);
    setStudent(null);
    setSessionMessage(message);
  };

  useEffect(() => {
    setOnSessionExpired(() => reset("Your session expired, please login again"));
    return () => setOnSessionExpired(null);
  }, []);

  const handleLogin = (role, data) => {
    clearSession();
    sessionStorage.setItem(role, JSON.stringify(data));
    setSessionMessage("");
    (role === "student" ? setStudent : setInstructor)(data);
  };

  if (instructor) return <Dashboard instructor={instructor} onLogout={() => reset()} />;
  if (student) return <StudentDashboard student={student} onLogout={() => reset()} />;
  return <Login onLogin={handleLogin} sessionMessage={sessionMessage} />;
}
