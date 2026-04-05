import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import WelcomePage from './pages/WelcomePage'
import ChatPage from './pages/ChatPage'
import PlanPage from './pages/PlanPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"      element={<WelcomePage />} />
        <Route path="/chat"  element={<ChatPage />} />
        <Route path="/plan"  element={<PlanPage />} />
        <Route path="*"      element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
