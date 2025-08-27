import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FileUploader } from '../FileUploader';

describe('FileUploader', () => {
  const mockOnFilesChange = jest.fn();
  
  beforeEach(() => {
    mockOnFilesChange.mockClear();
  });

  it('renders upload area with correct text', () => {
    render(
      <FileUploader 
        selectedFiles={[]} 
        onFilesChange={mockOnFilesChange} 
      />
    );
    
    expect(screen.getByText(/kéa thả file word vào đây/i)).toBeInTheDocument();
    expect(screen.getByText(/hỗ trợ định dạng: \.doc, \.docx/i)).toBeInTheDocument();
  });

  it('shows multiple file text in batch mode', () => {
    render(
      <FileUploader 
        selectedFiles={[]} 
        onFilesChange={mockOnFilesChange}
        multiple={true}
      />
    );
    
    expect(screen.getByText(/kéa thả nhiều file word/i)).toBeInTheDocument();
  });

  it('displays selected files', () => {
    const mockFile = new File(['content'], 'test.docx', { 
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
    });
    
    render(
      <FileUploader 
        selectedFiles={[mockFile]} 
        onFilesChange={mockOnFilesChange} 
      />
    );
    
    expect(screen.getByText('test.docx')).toBeInTheDocument();
  });

  it('disables upload when loading', () => {
    render(
      <FileUploader 
        selectedFiles={[]} 
        onFilesChange={mockOnFilesChange}
        loading={true}
      />
    );
    
    // Upload should be disabled when loading
    const uploadArea = screen.getByRole('button');
    expect(uploadArea).toBeDisabled();
  });
});