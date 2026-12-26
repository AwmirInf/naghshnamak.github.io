import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchSiteContent } from '../lib/api.js';

const SiteDataContext = createContext(null);

export function SiteDataProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchSiteContent();
      setState({ loading: false, error: null, data });
    } catch (error) {
      setState({ loading: false, error: error.message, data: null });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(
    () => ({
      ...state,
      reload: load,
      settings: state.data?.settings || {},
      departments: state.data?.departments || [],
      courses: state.data?.courses || [],
      workshops: state.data?.workshops || [],
    }),
    [state, load],
  );

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const context = useContext(SiteDataContext);
  if (!context) throw new Error('useSiteData must be used inside SiteDataProvider');
  return context;
}
