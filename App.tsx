
import React, { useState, useCallback } from 'react';
import { Feature, HistoryItem } from './types';
import Sidebar from './components/Sidebar';
import TopicSuggester from './components/TopicSuggester';
import LiteratureReview from './components/LiteratureReview';
import WritingAssistant from './components/WritingAssistant';
import DataVisualizer from './components/DataVisualizer';
import AudioTranscriber from './components/AudioTranscriber';
import SubmissionPrep from './components/SubmissionPrep';
import HistoryPanel from './components/HistoryPanel';
import { LogoIcon } from './components/Icons';

const App: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<Feature>(Feature.IDEATION);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const addToHistory = useCallback((item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
    setHistory(prev => [
      { 
        ...item, 
        id: Date.now().toString(), 
        timestamp: new Date().toLocaleTimeString() 
      }, 
      ...prev
    ]);
  }, []);

  const renderActiveFeature = () => {
    switch (activeFeature) {
      case Feature.IDEATION:
        return <TopicSuggester addToHistory={addToHistory} />;
      case Feature.LITERATURE:
        return <LiteratureReview addToHistory={addToHistory} />;
      case Feature.WRITING:
        return <WritingAssistant addToHistory={addToHistory} />;
      case Feature.VISUALIZATION:
        return <DataVisualizer addToHistory={addToHistory} />;
      case Feature.AUDIO:
        return <AudioTranscriber addToHistory={addToHistory} />;
      case Feature.SUBMISSION:
        return <SubmissionPrep addToHistory={addToHistory} />;
      default:
        return <TopicSuggester addToHistory={addToHistory} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans">
      <Sidebar activeFeature={activeFeature} setActiveFeature={setActiveFeature} />
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
             <span className="text-blue-600"><LogoIcon /></span>
             Nexus Scholar
          </h1>
          <div className="text-sm font-semibold text-slate-500">{activeFeature}</div>
        </header>
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 p-6 overflow-y-auto">
            {renderActiveFeature()}
          </div>
          <HistoryPanel history={history} setHistory={setHistory} />
        </div>
      </main>
    </div>
  );
};

export default App;
