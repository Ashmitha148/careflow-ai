/**
 * Global Zustand store for UI navigation, theme persistence, Copilot drawer state,
 * and live WebSocket notification/connection indicators.
 */
import { create } from 'zustand';

export const useStore = create((set) => ({
  activeTab: 'timeline', // 'timeline', 'replay', 'tasks', 'copilot', 'audit'
  selectedPatientId: 'a1111111-1111-1111-1111-111111111111',
  selectedEventType: null, // EventType filter
  isCopilotOpen: false,
  isMobileNavOpen: false, // off-canvas sidebar drawer on < lg screens
  theme: typeof window !== 'undefined' ? (localStorage.getItem('careflow_theme') || 'dark') : 'dark',
  unreadNotifications: 0,
  latestNotification: null, // most recent socket-delivered notification (for the toast)
  realtimeStatus: 'disconnected', // 'connecting' | 'connected' | 'disconnected' | 'error'

  // Actions
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedPatientId: (patientId) => set({ selectedPatientId: patientId }),
  setSelectedEventType: (eventType) => set({ selectedEventType: eventType }),
  toggleCopilot: () => set((state) => ({ isCopilotOpen: !state.isCopilotOpen })),
  setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),
  toggleMobileNav: () => set((state) => ({ isMobileNavOpen: !state.isMobileNavOpen })),
  setRealtimeStatus: (status) => set({ realtimeStatus: status }),
  setUnreadNotifications: (count) => set({ unreadNotifications: count }),
  setLatestNotification: (notification) => set({ latestNotification: notification }),
  clearLatestNotification: () => set({ latestNotification: null }),
  toggleTheme: () => set((state) => {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('careflow_theme', nextTheme);
    } catch {}
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
    return { theme: nextTheme };
  })
}));
