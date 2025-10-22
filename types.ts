import React from 'react';

export enum Feature {
  IDEATION = 'Topic & Innovation',
  LITERATURE = 'Literature Review',
  WRITING = 'Writing Assistant',
  VISUALIZATION = 'Data Visualization',
  AUDIO = 'Audio Transcription',
  SUBMISSION = 'Submission Prep',
}

export interface HistoryItem {
  id: string;
  feature: Feature;
  input: any;
  output: string | React.ReactNode;
  timestamp: string;
}

export interface GroundingSource {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
  }
}