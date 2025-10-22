
import React, { useState } from 'react';
import { HistoryItem } from '../types';
import { ChevronLeftIcon, ClockIcon, TrashIcon } from './Icons';

interface HistoryPanelProps {
  history: HistoryItem[];
  setHistory: React.Dispatch<React.SetStateAction<HistoryItem[]>>;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, setHistory }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (!isOpen) {
    return (
      <div className="fixed top-1/2 right-0 transform -translate-y-1/2 z-10">
        <button
          onClick={() => setIsOpen(true)}
          className="bg-white p-2 rounded-l-md shadow-lg border border-slate-200 hover:bg-slate-50"
        >
          <span className="w-6 h-6 text-slate-600"><ClockIcon /></span>
        </button>
      </div>
    );
  }

  return (
    <aside className="w-80 bg-white border-l border-slate-200 flex flex-col p-4 shadow-inner">
       <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <ClockIcon /> History
        </h3>
        <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-slate-800">
            <ChevronLeftIcon />
        </button>
      </div>
      
      {history.length > 0 && (
        <button 
          onClick={() => setHistory([])}
          className="w-full flex items-center justify-center gap-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-md p-2 mb-4 transition-colors"
        >
          <TrashIcon /> Clear History
        </button>
      )}

      <div className="flex-1 overflow-y-auto space-y-4">
        {history.length === 0 ? (
          <div className="text-center text-sm text-slate-500 pt-10">
            Your interactions will appear here.
          </div>
        ) : (
          history.map(item => (
            <div key={item.id} className="bg-slate-50 rounded-lg p-3 text-sm border border-slate-200">
              <p className="font-semibold text-slate-700">{item.feature}</p>
              <p className="text-xs text-slate-400 mb-2">{item.timestamp}</p>
              <div className="text-slate-600 truncate">
                <span className="font-medium">Input:</span> {typeof item.input === 'string' ? item.input : 'Complex Input'}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

export default HistoryPanel;
