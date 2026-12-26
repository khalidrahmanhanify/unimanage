import {
  BookOpen, Building2, CalendarCheck, CalendarRange, CircleDollarSign, ClipboardList, GraduationCap, House,
  Presentation, Settings, UserPlus, Users,
} from 'lucide-react'

/** Single source of truth for the rail, the phone menu and the search. */
export const navSections = [
  { title: 'Every day', items: [
    { name: 'Home', path: '/', icon: House, also: 'dashboard' },
    { name: 'Attendance', path: '/attendance', icon: CalendarCheck, also: 'register' },
    { name: 'Enrollments', path: '/enrollments', icon: UserPlus, also: 'rosters' },
    { name: 'Exams', path: '/exams', icon: ClipboardList, also: 'marks results' },
    { name: 'Finance', path: '/finance', icon: CircleDollarSign, also: 'invoices payments fees' },
  ] },
  { title: 'Records', items: [
    { name: 'Students', path: '/students', icon: Users },
    { name: 'Teachers', path: '/teachers', icon: GraduationCap },
    { name: 'Departments', path: '/departments', icon: Building2 },
    { name: 'Courses', path: '/courses', icon: BookOpen },
    { name: 'Course Offerings', path: '/course-offerings', icon: Presentation, also: 'classes' },
    { name: 'Academic Years', path: '/academic-years', icon: CalendarRange, also: 'semesters' },
  ] },
]
export const settingsPage = { name: 'Settings', path: '/settings', icon: Settings }
export const navItems = [...navSections.flatMap((section) => section.items), settingsPage]

/** Whether a page of the menu is the one on screen, also while one of its records is open. */
export const isOn = (path, pathname) => (path === '/' ? pathname === '/' : (pathname + '/').startsWith(path + '/'))

/** Things people come to do. Shown under New and in the search. */
export const quickActions = [
  { text: 'Add Student', to: '/students?new=1', icon: Users },
  { text: 'Enroll a Student', to: '/enrollments?new=1', icon: UserPlus },
  { text: 'Take Attendance', to: '/attendance', icon: CalendarCheck },
  { text: 'Schedule Exam', to: '/exams?new=1', icon: ClipboardList },
  { text: 'Record Payment', to: '/finance?tab=payments&new=1', icon: CircleDollarSign },
]
