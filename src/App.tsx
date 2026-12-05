import React from 'react';
import { ChatHeader } from './components/ChatHeader';
import { Sidebar } from './components/Sidebar';
import { ChatProvider, useChat } from './context/ChatContext';
import { ChatPage } from './pages/ChatPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const { activePage } = useChat();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <ChatHeader />
        {activePage === 'settings' ? <SettingsPage /> : <ChatPage />}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ChatProvider>
      <AppShell />
    </ChatProvider>
  );
}
