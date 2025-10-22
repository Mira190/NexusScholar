import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Feature } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';

type Section = 'Abstract' | 'Introduction' | 'Related Work';

interface WritingAssistantProps {
  addToHistory: (item: any) => void;
}

const WritingAssistant: React.FC<WritingAssistantProps> = ({ addToHistory }) => {
  const [text, setText] = useState('');
  const [section, setSection] = useState<Section>('Abstract');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!text) {
      setError('Please enter your draft text.');
      return;
    }
    setIsLoading(true);
    setError('');
    setResult('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const prompt = `You are a world-class academic editor for top-tier scientific publications. 
      Polish the following draft for the "${section}" section of a research paper. 
      Your task is to improve clarity, academic tone, flow, and conciseness. 
      Ensure the language is of the highest quality, suitable for a Nature or ICML publication.
      Do not change the core meaning or technical details.

      Draft:
      ---
      ${text}
      ---
      
      Return only the polished text.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        // FIX: Simplified the 'contents' parameter for a single text prompt.
        contents: prompt,
      });

      const polishedText = response.text;
      setResult(polishedText);
      addToHistory({
        feature: Feature.WRITING,
        input: { section, text },
        output: polishedText,
      });
    } catch (e: any) {
      console.error(e);
      setError('Failed to polish the text. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [text, section, addToHistory]);

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">AI Writing Assistant</h2>
      <p className="text-slate-600 mb-6">Enter your draft text for a specific section and get a professionally polished version.</p>
      
      <div className="space-y-4">
        <div className="flex space-x-2 bg-slate-200 p-1 rounded-lg">
          {(['Abstract', 'Introduction', 'Related Work'] as Section[]).map(s => (
            <button
              key={s}
              onClick={() => setSection(s)}
              className={`w-full py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                section === s ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Enter your draft ${section.toLowerCase()} here...`}
          className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
          rows={12}
        />
        <ActionButton onClick={handleSubmit} isLoading={isLoading}>
          Polish Text
        </ActionButton>
      </div>

      {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

      {result && (
        <ResultCard title={`Polished ${section}`}>
          <div className="whitespace-pre-wrap font-serif text-base">{result}</div>
        </ResultCard>
      )}
    </div>
  );
};

export default WritingAssistant;