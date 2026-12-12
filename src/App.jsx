import { useEffect, useState } from "react";
import { setOnSessionExpired } from "./api.js";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";

export default function App() {
  // keep the logged-in instructor after page refresh
  const [instructor, setInstructor] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("instructor"));
    } catch {
      return null;
    }
  });
  const [sessionMessage, setSessionMessage] = useState("");

  useEffect(() => {
    setOnSessionExpired(() => {
      sessionStorage.removeItem("instructor");
      setInstructor(null);
      setSessionMessage("Your session expired, please login again");
    });
    return () => setOnSessionExpired(null);
  }, []);

  const handleLogin = (data) => {
    sessionStorage.setItem("instructor", JSON.stringify(data));
    setSessionMessage("");
    setInstructor(data);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("instructor");
    setSessionMessage("");
    setInstructor(null);
  };

  return instructor ? (
    <Dashboard instructor={instructor} onLogout={handleLogout} />
  ) : (
    <Login onLogin={handleLogin} sessionMessage={sessionMessage} />
  );
}
