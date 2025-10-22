
import React, { useState, useCallback } from 'react';
import { UploadIcon } from '../Icons';

interface DropzoneProps {
  onFileUpload: (file: File) => void;
  acceptedTypes: string;
  labelText: string;
}

const Dropzone: React.FC<DropzoneProps> = ({ onFileUpload, acceptedTypes, labelText }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileUpload(e.dataTransfer.files[0]);
    }
  }, [onFileUpload]);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileUpload(e.target.files[0]);
    }
  };

  return (
    <label
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`flex justify-center w-full h-32 px-4 transition bg-white border-2 ${
        isDragging ? 'border-blue-600' : 'border-slate-300'
      } border-dashed rounded-md appearance-none cursor-pointer hover:border-slate-400 focus:outline-none`}
    >
      <span className="flex items-center space-x-2">
        <UploadIcon />
        <span className="font-medium text-slate-600">
          {labelText} or{' '}
          <span className="text-blue-600 underline">browse</span>
        </span>
      </span>
      <input 
        type="file" 
        name="file_upload" 
        className="hidden" 
        accept={acceptedTypes}
        onChange={handleFileChange}
      />
    </label>
  );
};

export default Dropzone;
