import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import EmployeeCallingPanel from "./pages/EmployeeCallingPanel";
import ManagerDashboard from "./pages/ManagerDashboard";
import CeoDashboard from "./pages/CeoDashboard";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/employee" element={<EmployeeCallingPanel />} />
        <Route path="/manager" element={<ManagerDashboard />} />
        <Route path="/ceo" element={<CeoDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
