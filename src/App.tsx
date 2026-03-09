import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from '@/store/appStore'
import HomePage from '@/pages/HomePage'
import SessionPage from '@/pages/SessionPage'
import VerifyPage from '@/pages/VerifyPage'
// TODO: re-enable when API is ready
// import ApiPage from '@/pages/ApiPage'
import Layout from '@/components/layout/Layout'

export default function App() {
    const { darkMode } = useAppStore()

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark')
        } else {
            document.documentElement.classList.remove('dark')
        }
    }, [darkMode])

    return (
        <Layout>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/session/:sessionId" element={<SessionPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                {/* TODO: re-enable when API is ready */}
                {/* <Route path="/api" element={<ApiPage />} /> */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Layout>
    )
}
