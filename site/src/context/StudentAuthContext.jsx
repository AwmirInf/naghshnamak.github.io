import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchStudentMe, loginStudent, logoutStudent, registerStudent } from '../lib/api.js';

const TOKEN_KEY = 'nn_student_token';
const StudentAuthContext = createContext(null);

export function StudentAuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  const applyAuth = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setStudent(data.student);
    return data.student;
  }, []);

  const refresh = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!savedToken) {
      setStudent(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await fetchStudentMe(savedToken);
      setToken(savedToken);
      setStudent(data.student);
      return data.student;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setStudent(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (phone, password) => applyAuth(await loginStudent({ phone, password })),
    [applyAuth],
  );

  const register = useCallback(
    async (payload) => applyAuth(await registerStudent(payload)),
    [applyAuth],
  );

  const logout = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setStudent(null);
    if (savedToken) await logoutStudent(savedToken).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ student, token, loading, login, register, logout, refresh, setStudent }),
    [student, token, loading, login, register, logout, refresh],
  );

  return <StudentAuthContext.Provider value={value}>{children}</StudentAuthContext.Provider>;
}

export function useStudentAuth() {
  const context = useContext(StudentAuthContext);
  if (!context) throw new Error('useStudentAuth must be used inside StudentAuthProvider');
  return context;
}
