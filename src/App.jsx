import React, { useState, useEffect, createContext, useContext } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ChatInterface from './components/ChatInterface';
import EssayStudio from './components/EssayStudio';
import ScholarshipFinder from './components/ScholarshipFinder';
import F1VisaCenter from './components/F1VisaCenter';
import ResumeBuilder from './components/ResumeBuilder';
import UniversityHub from './components/UniversityHub';
import ApplicationTracker from './components/ApplicationTracker';
import InterviewPrep from './components/InterviewPrep';
import ProfileAnalyzer from './components/ProfileAnalyzer';
import WorkProfile from './components/WorkProfile';
import HistoryLogs from './components/HistoryLogs';
import Settings from './components/Settings';
import Onboarding from './components/Onboarding';
import StatusBar from './components/StatusBar';
import { getProfile } from './utils/profileMemory';
import { checkOllama } from './utils/ollamaClient';
import { settingsClient, historyClient, logsClient, ping } from './utils/dataClient';

export const AppContext = createContext(null);
export function useApp() { return useContext(AppContext); }

const ROUTES = {
  dashboard: Dashboard, chat: ChatInterface, essay: EssayStudio,
  scholarships: ScholarshipFinder, f1visa: F1VisaCenter, resume: ResumeBuilder,
  universities: UniversityHub, tracker: ApplicationTracker, interview: InterviewPrep,
  profile: ProfileAnalyzer, workprofile: WorkProfile, history: HistoryLogs, settings: Settings,
};

export default function App() {
  const [route, setRoute] = useState('dashboard');
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState({ ollamaUrl: 'http://localhost:11434', model: 'llama3.2', humanize: true });
  const [ollamaStatus, setOllamaStatus] = useState({ online: false, models: [] });
  const [onboarding, setOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [serverReady, setServerReady] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    (async () => {
      // Wait for data server to be ready (Electron needs a moment to start it)
      let ready = false;
      for (let i = 0; i < 20; i++) {
        ready = await ping();
        if (ready) break;
        await new Promise(r => setTimeout(r, 300));
      }
      setServerReady(ready);

      try {
        const [p, s, h] = await Promise.all([
          getProfile(),
          settingsClient.get(),
          historyClient.get(),
        ]);
        setProfile(p);
        if (!p.onboarded) setOnboarding(true);
        if (s) setSettings(s);
        setChatHistory(h || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const checkStatus = async () => {
    const status = await checkOllama(settings.ollamaUrl);
    setOllamaStatus(status);
    return status;
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, [settings.ollamaUrl]);

  const refreshProfile = async () => {
    const p = await getProfile();
    setProfile(p);
  };

  const saveHistory = async (sessions) => {
    setChatHistory(sessions);
    await historyClient.save(sessions);
  };

  const updateSettings = async (s) => {
    setSettings(s);
    await settingsClient.save(s);
  };

  const addLog = (entry) => logsClient.add(entry);

  const ctx = {
    route, setRoute, profile, refreshProfile,
    settings, updateSettings,
    ollamaStatus, checkStatus,
    chatHistory, saveHistory,
    addLog, serverReady,
  };

  if (loading) return (
    <div className="h-screen w-screen bg-obsidian flex items-center justify-center">
      <div className="text-center animate-fade-in">
        <img
          src="/src/assets/logo.png"
          alt="THE IVORY INDEX"
          className="mx-auto mb-6"
          style={{ maxHeight: '220px', width: 'auto' }}
          onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
        />
        <div style={{ display: 'none' }}>
          <div className="font-serif text-5xl text-gold tracking-[0.3em] mb-4">THE IVORY INDEX</div>
        </div>
        <div className="section-label text-gold/50 tracking-[0.4em]">
          {serverReady ? 'loading...' : 'starting data server...'}
        </div>
        <div className="mt-6 w-32 h-px bg-gradient-to-r from-transparent via-gold to-transparent mx-auto animate-pulse" />
      </div>
    </div>
  );

  if (onboarding) return (
    <AppContext.Provider value={ctx}>
      <Onboarding onComplete={() => { setOnboarding(false); refreshProfile(); }} />
    </AppContext.Provider>
  );

  const Page = ROUTES[route] || Dashboard;

  return (
    <AppContext.Provider value={ctx}>
      <div className="h-screen w-screen bg-obsidian flex overflow-hidden font-sans">
        <div className="drag-region fixed top-0 left-0 right-0 h-8 z-50 pointer-events-none" />
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-hidden animate-fade-in">
            <Page key={route} />
          </main>
          <StatusBar />
        </div>
      </div>
    </AppContext.Provider>
  );
}
