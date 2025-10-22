import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Feature, GroundingSource } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';
import ReactMarkdown from 'react-markdown';

type PrepMode = 'matching' | 'coverLetter';

interface SubmissionPrepProps {
  addToHistory: (item: any) => void;
}

const SubmissionPrep: React.FC<SubmissionPrepProps> = ({ addToHistory }) => {
  const [mode, setMode] = useState<PrepMode>('matching');
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [result, setResult] = useState('');
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!title || !abstract) {
      setError('Please provide both a title and abstract.');
      return;
    }
    setIsLoading(true);
    setError('');
    setResult('');
    setSources([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      let prompt = '';
      let useSearch = false;

      if (mode === 'matching') {
        prompt = `Based on the following paper title and abstract, identify 3-5 suitable top-tier journals or conferences with currently open or recent calls for papers.
        For each suggestion, provide its name, submission deadline (if known), a brief summary of why it's a good fit, and its website URL.
        
        Title: "${title}"
        Abstract: "${abstract}"`;
        useSearch = true;
      } else {
        prompt = `Generate a professional and customizable cover letter for a research paper submission based on the provided title and abstract. 
        Use placeholders like [Journal/Conference Name], [Editor's Name], [Your Name and Affiliation], etc. The tone should be formal and respectful.
        
        Title: "${title}"
        Abstract: "${abstract}"`;
        useSearch = false;
      }
      
      const response = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          // FIX: Simplified the 'contents' parameter for a single text prompt.
          contents: prompt,
          ...(useSearch && { config: { tools: [{ googleSearch: {} }] } })
      });
      
      const text = response.text;
      const groundingSources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

      setResult(text);
      if(useSearch) setSources(groundingSources);

      addToHistory({
        feature: Feature.SUBMISSION,
        input: { mode, title, abstract },
        output: text,
      });

    } catch (e: any) {
      console.error(e);
      setError('Failed to generate submission materials. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [title, abstract, mode, addToHistory]);

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">Submission Preparation</h2>
      <p className="text-slate-600 mb-6">Find the perfect venue for your paper and generate a cover letter draft.</p>
      
      <div className="flex space-x-2 bg-slate-200 p-1 rounded-lg mb-4">
        {(['matching', 'coverLetter'] as PrepMode[]).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`w-full py-2 px-4 rounded-md text-sm font-medium transition-colors capitalize ${
              mode === m ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-slate-300'
            }`}
          >
            {m === 'matching' ? 'Venue Matching' : 'Cover Letter Generation'}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Paper Title"
          className="w-full p-3 border border-slate-300 rounded-lg"
        />
        <textarea
          value={abstract}
          onChange={(e) => setAbstract(e.target.value)}
          placeholder="Paper Abstract"
          className="w-full p-3 border border-slate-300 rounded-lg"
          rows={8}
        />
        <ActionButton onClick={handleSubmit} isLoading={isLoading}>
          {mode === 'matching' ? 'Find Venues' : 'Generate Cover Letter'}
        </ActionButton>
      </div>

      {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

      {result && (
        <ResultCard 
            title={mode === 'matching' ? 'Suggested Venues' : 'Generated Cover Letter'}
            sources={mode === 'matching' ? sources : undefined}
        >
            <ReactMarkdown>{result}</ReactMarkdown>
        </ResultCard>
      )}
    </div>
  );
};

export default SubmissionPrep;