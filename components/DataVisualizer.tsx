import React, { useState, useCallback } from 'react';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { Feature } from '../types';
import ActionButton from './common/ActionButton';
import ResultCard from './common/ResultCard';
import Dropzone from './common/Dropzone';
import { fileToBase64 } from '../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type VizMode = 'csv' | 'image';

interface DataVisualizerProps {
  addToHistory: (item: any) => void;
}

const DataVisualizer: React.FC<DataVisualizerProps> = ({ addToHistory }) => {
  const [mode, setMode] = useState<VizMode>('csv');
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [chartData, setChartData] = useState<any[] | null>(null);
  const [chartConfig, setChartConfig] = useState<any | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = useCallback((uploadedFile: File) => {
    setFile(uploadedFile);
    setChartData(null);
    setChartConfig(null);
    setEditedImage(null);
    setError('');

    if (uploadedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview(reader.result as string);
      };
      reader.readAsDataURL(uploadedFile);
    } else {
      setFilePreview(uploadedFile.name);
    }
  }, []);

  const handleVisualize = useCallback(async () => {
    if (!file) {
      setError('Please upload a file.');
      return;
    }
    setIsLoading(true);
    setError('');

    try {
      if (mode === 'csv') {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const text = e.target?.result as string;
          const lines = text.split('\n').slice(0, 6); // Header + 5 rows
          const headers = lines[0];
          const sampleData = lines.slice(1).join('\n');

          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
          const genPrompt = `Based on the following CSV data headers and sample rows, generate a JSON configuration for a Recharts chart.
          The JSON should be structured like this: { "chartType": "BarChart", "data": [ ... ], "config": { "xAxisKey": "...", "bars": [{ "key": "...", "color": "..." }] } }.
          Choose the best chart type (BarChart, LineChart, etc.) to visualize this data for a research paper.
          The "data" array should contain the parsed CSV data as JSON objects.
          
          Headers: ${headers}
          Sample Data:
          ${sampleData}`;

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            // FIX: Simplified the 'contents' parameter for a single text prompt.
            contents: genPrompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        chartType: { type: Type.STRING },
                        data: {
                            type: Type.ARRAY,
                            items: { type: Type.OBJECT, properties: {} }
                        },
                        config: {
                            type: Type.OBJECT,
                            properties: {
                                xAxisKey: { type: Type.STRING },
                                bars: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            key: { type: Type.STRING },
                                            color: { type: Type.STRING }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
          });
          
          const jsonResponse = JSON.parse(response.text);
          setChartConfig(jsonResponse.config);
          setChartData(jsonResponse.data);
          addToHistory({
            feature: Feature.VISUALIZATION,
            input: `CSV: ${file.name}`,
            output: 'Generated chart'
          });
        };
        reader.readAsText(file);
      } else { // Image mode
        if (!prompt) {
          setError('Please provide instructions for editing the image.');
          setIsLoading(false);
          return;
        }
        const base64Data = await fileToBase64(file);
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { data: base64Data, mimeType: file.type } },
                    { text: prompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        
        const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
        if (imagePart && imagePart.inlineData) {
            const newImageBase64 = imagePart.inlineData.data;
            const newImageUrl = `data:${imagePart.inlineData.mimeType};base64,${newImageBase64}`;
            setEditedImage(newImageUrl);
            addToHistory({
              feature: Feature.VISUALIZATION,
              input: `Image: ${file.name}, Prompt: ${prompt}`,
              output: 'Generated image'
            });
        }
      }
    } catch (e: any) {
      console.error(e);
      setError('Failed to process the file. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [file, mode, prompt, addToHistory]);

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">Data Visualization</h2>
      <p className="text-slate-600 mb-6">Generate charts from CSV data or edit images for your paper's figures.</p>

      <div className="flex space-x-2 bg-slate-200 p-1 rounded-lg mb-4">
        {(['csv', 'image'] as VizMode[]).map(m => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setFile(null);
              setFilePreview(null);
              setError('');
            }}
            className={`w-full py-2 px-4 rounded-md text-sm font-medium transition-colors capitalize ${
              mode === m ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-slate-300'
            }`}
          >
            {m === 'csv' ? 'Chart from CSV' : 'Edit Image'}
          </button>
        ))}
      </div>
      
      <div className="space-y-4">
        <Dropzone 
          onFileUpload={handleFileChange}
          acceptedTypes={mode === 'csv' ? '.csv' : 'image/*'}
          labelText={mode === 'csv' ? 'Drop your CSV file here' : 'Drop your image here'}
        />
        {filePreview && (
          <div className="p-3 bg-slate-100 rounded-lg text-sm text-slate-700">
            {mode === 'image' ? <img src={filePreview} alt="Preview" className="max-h-40 rounded-md mx-auto" /> : `File: ${filePreview}`}
          </div>
        )}

        {mode === 'image' && file && (
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., 'Change the color of the bars to a gradient of blue', 'Add a label pointing to the peak with the text "Optimal Result"' "
            className="w-full p-3 border border-slate-300 rounded-lg"
            rows={2}
          />
        )}
        <ActionButton onClick={handleVisualize} isLoading={isLoading}>
          {mode === 'csv' ? 'Generate Chart' : 'Edit Image'}
        </ActionButton>
      </div>

      {error && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg">{error}</div>}

      {chartData && chartConfig && (
        <ResultCard title="Generated Chart">
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={chartConfig.xAxisKey} />
                <YAxis />
                <Tooltip />
                <Legend />
                {chartConfig.bars.map((bar: any) => (
                  <Bar key={bar.key} dataKey={bar.key} fill={bar.color} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ResultCard>
      )}

      {editedImage && (
        <ResultCard title="Edited Image">
          <img src={editedImage} alt="Edited result" className="max-w-full mx-auto rounded-lg" />
        </ResultCard>
      )}
    </div>
  );
};

export default DataVisualizer;