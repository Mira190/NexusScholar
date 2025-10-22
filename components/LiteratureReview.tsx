import React, { useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Feature, GroundingSource } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';
import ReactMarkdown from 'react-markdown';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { BarChartIcon, BulbIcon, DownloadIcon, BookOpenIcon, TrendingUpIcon, TableIcon } from './Icons';


interface LiteratureReviewProps {
  addToHistory: (item: any) => void;
}

interface PaperLink {
  title: string;
  pdfUrl: string;
}

interface CitationTrendData {
  year: number;
  [paper: string]: number;
}

interface ExperimentalData {
  papers: string[];
  metrics: string[];
  values: (number | string)[][];
}

interface VisualizationData {
  themeAnalysis: { theme: string; count: number }[];
  researchGaps: string[];
  paperLinks?: PaperLink[];
  citationTrends?: CitationTrendData[];
  experimentalData?: ExperimentalData;
}


const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const HeatmapCell: React.FC<{ value: number | string }> = ({ value }) => {
    const isNumeric = typeof value === 'number';
    let bgColor = 'bg-slate-50';
    let textColor = 'text-slate-800';
    
    // Simple color scale for numeric values (assuming normalized or comparable scale)
    if (isNumeric) {
        if (value > 0.9) bgColor = 'bg-emerald-500';
        else if (value > 0.8) bgColor = 'bg-emerald-400';
        else if (value > 0.7) bgColor = 'bg-emerald-300';
        else if (value > 0.5) bgColor = 'bg-emerald-200';
        else bgColor = 'bg-emerald-100';

        if (value > 0.8) textColor = 'text-white';
    }

    return (
        <div className={`p-2 text-center text-sm rounded ${bgColor} ${textColor}`}>
            {value}
        </div>
    );
};


const LiteratureReview: React.FC<LiteratureReviewProps> = ({ addToHistory }) => {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [visualizationData, setVisualizationData] = useState<VisualizationData | null>(null);
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState('');

  const handleDownloadAll = useCallback(async () => {
    if (!visualizationData?.paperLinks) return;
    setIsDownloading(true);

    const papers = visualizationData.paperLinks;
    for (const paper of papers) {
        if (paper.pdfUrl) {
            try {
                const link = document.createElement('a');
                link.href = paper.pdfUrl;
                // Sanitize filename and limit length
                const fileName = `${paper.title.replace(/[^a-z0-9\s-]/gi, '').trim().replace(/\s+/g, '_').slice(0, 60)}.pdf`;
                link.setAttribute('download', fileName);
                link.setAttribute('target', '_blank');
                link.setAttribute('rel', 'noopener noreferrer');
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                // Wait a moment between initiating downloads to avoid browser blocking
                await new Promise(resolve => setTimeout(resolve, 500));
            } catch (err) {
                console.error(`Failed to initiate download for ${paper.title}:`, err);
            }
        }
    }

    setIsDownloading(false);
  }, [visualizationData]);


  const handleSubmit = useCallback(async () => {
    if (!topic) {
      setError('Please enter a specific research topic.');
      return;
    }
    setIsLoading(true);
    setError('');
    setResult('');
    setVisualizationData(null);
    setSources([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const prompt = `Please perform an automated literature search and analysis on the topic: "${topic}". Focus on recent and highly-cited papers.

      Part 1: Innovative Review
      Write a review in Markdown format that synthesizes key findings, methodologies, and contributions. Group similar papers thematically and highlight research gaps.

      Part 2: Visualization and Data Aggregation JSON
      After the review, provide a single JSON object for visualization purposes, enclosed in a code block. The JSON must have the following structure:
      \`\`\`json_visualize
      {
        "themeAnalysis": [{ "theme": "Theme Name", "count": 5 }, ...],
        "researchGaps": ["Gap identified...", ...],
        "paperLinks": [{ "title": "Full Paper Title", "pdfUrl": "https://.../paper.pdf" }, ...],
        "citationTrends": [
          { "year": 2021, "Paper A Shortname": 50, "Paper B Shortname": 30 },
          { "year": 2022, "Paper A Shortname": 150, "Paper B Shortname": 90 },
          { "year": 2023, "Paper A Shortname": 300, "Paper B Shortname": 210 }
        ],
        "experimentalData": {
          "papers": ["Paper A Shortname", "Paper B Shortname", "Paper C Shortname"],
          "metrics": ["Accuracy", "F1 Score", "Inference Speed (ms)"],
          "values": [
            [0.92, 0.91, 50],
            [0.89, 0.88, 45],
            [0.93, 0.93, 65]
          ]
        }
      }
      \`\`\`
      - "themeAnalysis": Quantify prevalence of major themes.
      - "researchGaps": List critical gaps for future work.
      - "paperLinks": Provide direct PDF download links for key papers.
      - "citationTrends": Track citation counts over the last 3-5 years for 2-4 seminal papers. Use short, readable paper names.
      - "experimentalData": Create a matrix comparing key experimental results (e.g., accuracy, performance metrics) across top papers. Use the same short paper names.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text;
      const groundingSources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

      const jsonRegex = /```json_visualize\s*([\s\S]*?)\s*```/;
      const match = text.match(jsonRegex);
      
      let reviewText = text;

      if (match && match[1]) {
        try {
          const jsonString = match[1];
          const vizData = JSON.parse(jsonString);
          setVisualizationData(vizData);
          reviewText = text.replace(jsonRegex, '').trim();
        } catch (e) {
          console.error("Failed to parse visualization JSON:", e);
        }
      }
      
      setResult(reviewText);
      setSources(groundingSources);

      addToHistory({
        feature: Feature.LITERATURE,
        input: topic,
        output: reviewText,
      });
    } catch (e: any) {
      console.error(e);
      setError('Failed to generate literature review. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [topic, addToHistory]);
  
  const trendKeys = visualizationData?.citationTrends && visualizationData.citationTrends.length > 0
    ? Object.keys(visualizationData.citationTrends[0]).filter(key => key !== 'year')
    : [];

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">Automated Literature Review</h2>
      <p className="text-slate-600 mb-6">Provide a focused research topic to generate an innovative review and visualize core findings.</p>
      
      <div className="space-y-4">
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., 'Federated learning with differential privacy', 'Graph neural networks for drug discovery'"
          className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
          rows={3}
        />
        <ActionButton onClick={handleSubmit} isLoading={isLoading}>
          Generate Review & Visualize
        </ActionButton>
      </div>

      {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

      {visualizationData?.citationTrends || visualizationData?.experimentalData ? (
        <ResultCard title="Aggregated Data Analysis">
           {visualizationData?.citationTrends && visualizationData.citationTrends.length > 0 && (
                <div className="mb-12">
                    <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><TrendingUpIcon /> Citation Trends</h4>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={visualizationData.citationTrends} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="year" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                {trendKeys.map((key, index) => (
                                    <Line key={key} type="monotone" dataKey={key} stroke={COLORS[index % COLORS.length]} strokeWidth={2} />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}
            {visualizationData?.experimentalData && (
                <div>
                     <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><TableIcon /> Experimental Data Heatmap</h4>
                     <div className="grid gap-1" style={{gridTemplateColumns: `repeat(${visualizationData.experimentalData.papers.length + 1}, minmax(0, 1fr))`}}>
                        {/* Header */}
                        <div></div>
                        {visualizationData.experimentalData.papers.map(paper => (
                            <div key={paper} className="font-semibold text-sm text-slate-600 p-2 text-center">{paper}</div>
                        ))}
                        {/* Rows */}
                        {visualizationData.experimentalData.metrics.map((metric, rowIndex) => (
                            <React.Fragment key={metric}>
                                <div className="font-semibold text-sm text-slate-600 p-2 flex items-center">{metric}</div>
                                {visualizationData.experimentalData.papers.map((_, colIndex) => (
                                    <HeatmapCell key={`${rowIndex}-${colIndex}`} value={visualizationData.experimentalData!.values[rowIndex][colIndex]} />
                                ))}
                            </React.Fragment>
                        ))}
                     </div>
                </div>
            )}
        </ResultCard>
      ) : null}


      {visualizationData && (visualizationData.themeAnalysis?.length > 0 || visualizationData.researchGaps?.length > 0) && (
        <ResultCard title="Visualized Core Findings">
          {visualizationData.themeAnalysis && visualizationData.themeAnalysis.length > 0 && (
            <div className="mb-8">
              <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><BarChartIcon /> Key Theme Prevalence</h4>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visualizationData.themeAnalysis} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="theme" type="category" width={150} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" name="Paper Count">
                      {visualizationData.themeAnalysis.map((entry:any, index:number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          {visualizationData.researchGaps && visualizationData.researchGaps.length > 0 && (
            <div>
               <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-2"><BulbIcon /> Identified Research Gaps</h4>
               <ul className="space-y-2 list-disc pl-5">
                {visualizationData.researchGaps.map((gap: string, index: number) => (
                  <li key={index} className="text-slate-600">{gap}</li>
                ))}
               </ul>
            </div>
          )}
        </ResultCard>
      )}

      {visualizationData?.paperLinks && visualizationData.paperLinks.length > 0 && (
        <ResultCard title="Referenced Papers">
          <div className="flex justify-end mb-4">
            <button
              onClick={handleDownloadAll}
              disabled={isDownloading || isLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all"
            >
              {isDownloading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Downloading...
                </>
              ) : (
                <><DownloadIcon /> Download All PDFs</>
              )}
            </button>
          </div>
           <ul className="space-y-3">
            {visualizationData.paperLinks.map((paper, index) => (
                <li key={index} className="flex items-start gap-3 p-2 rounded-md">
                    <span className="text-slate-400 pt-1"><BookOpenIcon /></span>
                    <div>
                        <p className="font-semibold text-slate-800">{paper.title}</p>
                        <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline break-all">
                            {paper.pdfUrl}
                        </a>
                    </div>
                </li>
            ))}
        </ul>
        </ResultCard>
      )}

      {result && (
        <ResultCard title="Innovative Review" sources={sources}>
          <ReactMarkdown>{result}</ReactMarkdown>
        </ResultCard>
      )}
    </div>
  );
};

export default LiteratureReview;