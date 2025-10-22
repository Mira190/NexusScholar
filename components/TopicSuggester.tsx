import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Feature, GroundingSource } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';
import ReactMarkdown from 'react-markdown';

interface TopicSuggesterProps {
  addToHistory: (item: any) => void;
}

const TopicSuggester: React.FC<TopicSuggesterProps> = ({ addToHistory }) => {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!topic) {
      setError('Please enter a research field.');
      return;
    }
    setIsLoading(true);
    setError('');
    setResult('');
    setSources([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const prompt = `Acting as a senior research scientist, analyze the current trends and recent publications in the field of "${topic}". 
      Based on Google Search results, identify 3-5 promising research directions or novel innovation points that could lead to a top-tier conference or journal publication. 
      For each suggestion, provide a brief justification highlighting its potential impact and novelty.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        // FIX: Simplified the 'contents' parameter for a single text prompt.
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text;
      const groundingSources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      setResult(text);
      setSources(groundingSources);
      addToHistory({
        feature: Feature.IDEATION,
        input: topic,
        output: text,
      });
    } catch (e: any) {
      console.error(e);
      setError('Failed to generate suggestions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [topic, addToHistory]);

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">Topic & Innovation Suggestions</h2>
      <p className="text-slate-600 mb-6">Enter a broad research field to discover trending topics and potential innovation points, powered by Google Search.</p>
      
      <div className="space-y-4">
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., 'Large Language Models for Code Generation', 'Quantum Machine Learning', 'Organ-on-a-chip technology'"
          className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
          rows={3}
        />
        <ActionButton onClick={handleSubmit} isLoading={isLoading}>
          Generate Ideas
        </ActionButton>
      </div>

      {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

      {result && (
        <ResultCard title="Generated Research Directions" sources={sources}>
          <ReactMarkdown>{result}</ReactMarkdown>
        </ResultCard>
      )}
    </div>
  );
};

export default TopicSuggester;