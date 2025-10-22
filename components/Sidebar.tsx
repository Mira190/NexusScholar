
import React from 'react';
import { Feature } from '../types';
import { BookOpenIcon, BulbIcon, EditIcon, MicIcon, PaperPlaneIcon, BarChartIcon } from './Icons';

interface SidebarProps {
  activeFeature: Feature;
  setActiveFeature: (feature: Feature) => void;
}

const featureIcons: Record<Feature, React.ReactNode> = {
  [Feature.IDEATION]: <BulbIcon />,
  [Feature.LITERATURE]: <BookOpenIcon />,
  [Feature.WRITING]: <EditIcon />,
  [Feature.VISUALIZATION]: <BarChartIcon />,
  [Feature.AUDIO]: <MicIcon />,
  [Feature.SUBMISSION]: <PaperPlaneIcon />,
};

const Sidebar: React.FC<SidebarProps> = ({ activeFeature, setActiveFeature }) => {
  return (
    <nav className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col shadow-md">
      <div className="flex-grow">
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 px-2">Tools</h2>
        <ul className="space-y-2">
          {Object.values(Feature).map(feature => (
            <li key={feature}>
              <button
                onClick={() => setActiveFeature(feature)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeFeature === feature
                    ? 'bg-blue-50 text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <span className="w-5 h-5">{featureIcons[feature]}</span>
                {feature}
              </button>
            </li>
          ))}
        </ul>
      </div>
       <div className="flex-shrink-0 text-center text-xs text-slate-400 p-2">
            <p>&copy; 2024 Nexus Scholar</p>
            <p>Powered by Gemini</p>
        </div>
    </nav>
  );
};

export default Sidebar;
