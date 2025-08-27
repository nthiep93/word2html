import { useCallback } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ConvertedFile, ExportFormat } from '../types';
import { message } from 'antd';

export function useFileExport() {
  const downloadHtml = useCallback((file: ConvertedFile, includeCSS: boolean = true) => {
    let content = file.htmlContent;
    
    if (includeCSS && file.customCSS) {
      content = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>${file.name}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        table { border-collapse: collapse; width: 100%; margin: 16px 0; }
        table td, table th { padding: 8px 12px; text-align: left; }
        table th { background-color: #fafafa; font-weight: 600; }
        ${file.customCSS}
    </style>
</head>
<body>
    ${content}
</body>
</html>`;
    }

    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.name.replace(/\.[^/.]+$/, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    message.success('File HTML đã được tải xuống!');
  }, []);

  const downloadPDF = useCallback(async (file: ConvertedFile) => {
    try {
      // Create a temporary container
      const container = document.createElement('div');
      container.innerHTML = file.htmlContent;
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '800px';
      container.style.padding = '40px';
      container.style.fontFamily = 'Arial, sans-serif';
      
      // Add CSS styles
      if (file.customCSS) {
        const style = document.createElement('style');
        style.textContent = file.customCSS;
        container.appendChild(style);
      }
      
      document.body.appendChild(container);
      
      // Convert to canvas
      const canvas = await html2canvas(container, {
        width: 800,
        height: container.scrollHeight,
        scale: 2
      });
      
      document.body.removeChild(container);
      
      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${file.name.replace(/\.[^/.]+$/, '')}.pdf`);
      message.success('File PDF đã được tạo và tải xuống!');
      
    } catch (error) {
      console.error('PDF export error:', error);
      message.error('Lỗi khi xuất file PDF');
    }
  }, []);

  const exportFile = useCallback(async (file: ConvertedFile, format: ExportFormat, options?: any) => {
    switch (format) {
      case 'html':
        downloadHtml(file, options?.includeCSS ?? true);
        break;
      case 'pdf':
        await downloadPDF(file);
        break;
      default:
        message.error('Định dạng xuất không được hỗ trợ');
    }
  }, [downloadHtml, downloadPDF]);

  return {
    downloadHtml,
    downloadPDF,
    exportFile
  };
}