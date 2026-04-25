import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ReviewPage from './pages/ReviewPage'
import ReviewResultPage from './pages/ReviewResultPage'
import StudyStatsPage from './pages/StudyStatsPage'
import WordbookPage from './pages/WordbookPage'
import WordListPage from './pages/WordListPage'
import WordDetailPage from './pages/WordDetailPage'
import AddWordPage from './pages/AddWordPage'
import ImportPage from './pages/ImportPage'
import StatsPage from './pages/StatsPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/review/result" element={<ReviewResultPage />} />
        <Route path="/study-stats" element={<StudyStatsPage />} />
        <Route path="/wordbooks" element={<WordbookPage />} />
        <Route path="/wordbooks/:id" element={<WordListPage />} />
        <Route path="/words/:id" element={<WordDetailPage />} />
        <Route path="/add" element={<AddWordPage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}
