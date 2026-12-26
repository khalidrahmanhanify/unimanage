import { lazy, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Tooltip } from 'radix-ui'
import { Toaster } from 'sonner'

import DashboardLayout from './layouts/DashboardLayout'
import Login from './pages/Login'
import { ConfirmHost } from './components/ui'
import { useTheme } from './lib/theme'

const load = {
  Dashboard: () => import('./pages/Dashboard'),
  Attendance: () => import('./pages/attendance/Attendance'),
  Enrollments: () => import('./pages/enrollments/Enrollments'),
  Exams: () => import('./pages/exams/Exams'),
  Finance: () => import('./pages/finance/Finance'),
  Students: () => import('./pages/students/Students'),
  Student: () => import('./pages/students/Student'),
  Teachers: () => import('./pages/teachers/Teachers'),
  Teacher: () => import('./pages/teachers/Teacher'),
  Departments: () => import('./pages/departments/Departments'),
  Courses: () => import('./pages/courses/Courses'),
  CourseOfferings: () => import('./pages/course-offerings/CourseOfferings'),
  AcademicYears: () => import('./pages/academic-years/AcademicYears'),
  Settings: () => import('./pages/settings/Settings'),
}

const Dashboard = lazy(load.Dashboard)
const Attendance = lazy(load.Attendance)
const Enrollments = lazy(load.Enrollments)
const Exams = lazy(load.Exams)
const Finance = lazy(load.Finance)
const Students = lazy(load.Students)
const Student = lazy(load.Student)
const Teachers = lazy(load.Teachers)
const Teacher = lazy(load.Teacher)
const Departments = lazy(load.Departments)
const Courses = lazy(load.Courses)
const CourseOfferings = lazy(load.CourseOfferings)
const AcademicYears = lazy(load.AcademicYears)
const Settings = lazy(load.Settings)

// ==========================================
// ADMIN LOGIN SETTINGS
// ==========================================

const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = 'admin@123'

const AUTH_STORAGE_KEY = 'unimanage-admin-auth'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  const { dark } = useTheme()

  // Fetch the other pages once the first one is up, so that every click in the rail opens at once.
  useEffect(() => {
    if (!isAuthenticated) return
    const timer = setTimeout(() => Object.values(load).forEach((page) => page().catch(() => {})), 1500)
    return () => clearTimeout(timer)
  }, [isAuthenticated])

  const handleLogin = (username, password) => {
    if (username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, 'true')
      } catch {
        // Continue for this session if storage is unavailable.
      }

      setIsAuthenticated(true)

      return true
    }

    return false
  }

  const handleExit = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY)
    } catch {
      // Ignore storage errors.
    }

    setIsAuthenticated(false)
  }

  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={250} skipDelayDuration={200}>
        <Routes>
          {!isAuthenticated ? (
            <Route path="*" element={<Login onLogin={handleLogin} />} />
          ) : (
            <>
              <Route element={<DashboardLayout onExit={handleExit} />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/enrollments" element={<Enrollments />} />
                <Route path="/exams" element={<Exams />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/students" element={<Students />} />
                <Route path="/students/:id" element={<Student />} />
                <Route path="/teachers" element={<Teachers />} />
                <Route path="/teachers/:id" element={<Teacher />} />
                <Route path="/departments" element={<Departments />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/course-offerings" element={<CourseOfferings />} />
                <Route path="/academic-years" element={<AcademicYears />} />
                <Route path="/settings" element={<Settings />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          )}
        </Routes>

        <Toaster
          position="top-center"
          richColors
          closeButton
          theme={dark ? 'dark' : 'light'}
          toastOptions={{ style: { fontSize: 14 } }}
        />

        <ConfirmHost />
      </Tooltip.Provider>
    </MotionConfig>
  )
}

export default App
