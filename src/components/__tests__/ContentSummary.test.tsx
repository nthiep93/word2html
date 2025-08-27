import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { ContentSummary } from '../ContentSummary';

describe('ContentSummary', () => {
  const mockProps = {
    htmlContent: '<h1>Test Title</h1><p>This is a test paragraph with some content to analyze.</p>',
    tableOfContents: [
      { id: 'h1', text: 'Test Title', displayText: 'Test Title', level: 1, index: 0, style: null, numberingText: '' }
    ],
    fileName: 'test.docx'
  };

  beforeEach(() => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn(() => Promise.resolve()),
      },
    });
  });

  it('renders loading state initially', () => {
    render(<ContentSummary {...mockProps} />);
    expect(screen.getByText('Đang phân tích nội dung...')).toBeInTheDocument();
  });

  it('renders summary after analysis', async () => {
    render(<ContentSummary {...mockProps} />);
    
    await waitFor(() => {
      expect(screen.getByText('📋 Content Summary')).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByText('📊 Document Statistics')).toBeInTheDocument();
    expect(screen.getByText('🎯 Main Points')).toBeInTheDocument();
    expect(screen.getByText('🏷️ Key Topics')).toBeInTheDocument();
  });

  it('shows export buttons', async () => {
    render(<ContentSummary {...mockProps} />);
    
    await waitFor(() => {
      expect(screen.getByText('Copy Summary')).toBeInTheDocument();
      expect(screen.getByText('Export Summary')).toBeInTheDocument();
    });
  });

  it('handles empty content gracefully', async () => {
    const emptyProps = {
      ...mockProps,
      htmlContent: ''
    };
    
    render(<ContentSummary {...emptyProps} />);
    
    await waitFor(() => {
      expect(screen.getByText('Word Count')).toBeInTheDocument();
    });
  });
});