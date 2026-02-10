import React, { useState } from 'react';
import React, { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { getMathAdvice, generateQuiz, speakText, searchLatestExams } from './geminiService';
import LearnTab from './LearnTab';
import ChatTab from './ChatTab';
import ProfileTab from './ProfileTab';
function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [userLevel, setUserLevel] = useState<number>(1); // Example state for user level

  return (
    <div className="min-h-screen bg-[#0b1220] text-[#eef1ff] flex flex-col">
      <Header level={userLevel} />

      <main className="flex-grow container px-4 pb-[90px] mx-auto max-w-lg">
        {activeTab === 'home' && <HomeTab onTabChange={setActiveTab} />}
        {activeTab === 'learn' && <LearnTab />}
        {activeTab === 'chat' && <ChatTab />}
        {activeTab === 'profile' && <ProfileTab />}
      </main>

      <Footer activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}

export default App;
