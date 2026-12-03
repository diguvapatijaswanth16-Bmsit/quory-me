import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { AppShell } from './components/AppShell';
import { Spinner } from './components/ui';
import Landing from './pages/Landing';
import { Login, Register } from './pages/Auth';
import StudentDashboard from './pages/student/Dashboard';
import Assessments from './pages/student/Assessments';
import DiagnosticRunner from './pages/student/DiagnosticRunner';
import AssessmentResult from './pages/student/AssessmentResult';
import KnowledgeMapPage from './pages/student/KnowledgeMapPage';
import Lessons from './pages/student/Lessons';
import Topics from './pages/student/Topics';
import TopicView from './pages/student/TopicView';
import Checkin from './pages/student/Checkin';
import LessonView from './pages/student/LessonView';
import Tutor from './pages/student/Tutor';
import ProgressPage from './pages/student/Progress';
import Planner from './pages/student/Planner';
import Achievements from './pages/student/Achievements';
import TeacherOverview from './pages/teacher/Overview';
import ClassDetail from './pages/teacher/ClassDetail';
import TeacherStudent from './pages/teacher/StudentDetail';
import ParentOverview from './pages/parent/Overview';
import ChildDetail from './pages/parent/ChildDetail';

function RequireRole({ role, children }: { role: 'student' | 'teacher' | 'parent'; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/student"
        element={
          <RequireRole role="student">
            <AppShell />
          </RequireRole>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="diagnostic/:assessmentId" element={<DiagnosticRunner />} />
        <Route path="result/:assessmentId" element={<AssessmentResult />} />
        <Route path="map" element={<KnowledgeMapPage />} />
        <Route path="lessons" element={<Lessons />} />
        <Route path="topics" element={<Topics />} />
        <Route path="topics/:chapterId" element={<TopicView />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="lessons/:lessonId" element={<LessonView />} />
        <Route path="tutor" element={<Tutor />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="planner" element={<Planner />} />
        <Route path="achievements" element={<Achievements />} />
      </Route>

      <Route
        path="/teacher"
        element={
          <RequireRole role="teacher">
            <AppShell />
          </RequireRole>
        }
      >
        <Route index element={<TeacherOverview />} />
        <Route path="classes/:classId" element={<ClassDetail />} />
        <Route path="students/:studentId" element={<TeacherStudent />} />
      </Route>

      <Route
        path="/parent"
        element={
          <RequireRole role="parent">
            <AppShell />
          </RequireRole>
        }
      >
        <Route index element={<ParentOverview />} />
        <Route path="children/:studentId" element={<ChildDetail />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
