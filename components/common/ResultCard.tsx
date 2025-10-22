
import React from 'react';
import { GroundingSource } from '../../types';
import { LinkIcon } from '../Icons';

interface ResultCardProps {
  title: string;
  children: React.ReactNode;
  sources?: GroundingSource[];
}

const ResultCard: React.FC<ResultCardProps> = ({ title, children, sources }) => {
  return (
    <div className="mt-6 bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-200">
        <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      </div>
      <div className="p-5 prose prose-slate max-w-none prose-p:my-2 prose-headings:my-3">
        {children}
      </div>
      {sources && sources.length > 0 && (
        <div className="p-5 bg-slate-50 border-t border-slate-200">
          <h4 className="text-sm font-semibold text-slate-600 mb-2 flex items-center gap-2">
            <LinkIcon /> Sources
          </h4>
          <ul className="space-y-1">
            {sources.map((source, index) => {
                const uri = source.web?.uri || source.maps?.uri;
                const title = source.web?.title || source.maps?.title || uri;
                return uri ? (
                    <li key={index} className="text-xs">
                        <a href={uri} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
                            {title}
                        </a>
                    </li>
                ) : null;
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ResultCard;
