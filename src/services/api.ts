// API service for file conversion backend

const API_BASE_URL = typeof window !== 'undefined' && window.location.hostname === 'localhost' 
  ? 'http://localhost:5000' 
  : '';

export interface ConversionResponse {
  success: boolean;
  filename: string;
  message: string;
}

export interface ErrorResponse {
  error: string;
}

/**
 * Convert a file to the specified format
 */
export async function convertFile(
  file: File,
  targetFormat: string
): Promise<ConversionResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('format', targetFormat);

  const response = await fetch(`${API_BASE_URL}/convert`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData: ErrorResponse = await response.json();
    throw new Error(errorData.error || 'Conversion failed');
  }

  return response.json();
}

/**
 * Download a converted file
 */
export function getDownloadUrl(filename: string): string {
  return `${API_BASE_URL}/download/${encodeURIComponent(filename)}`;
}

/**
 * Trigger download of a converted file
 */
export async function downloadFile(filename: string): Promise<void> {
  const url = getDownloadUrl(filename);
  
  try {
    // Fetch the file as a blob
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Download failed');
    }
    
    // Try to get filename from Content-Disposition header
    const contentDisposition = response.headers.get('Content-Disposition');
    let downloadFilename = filename;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        downloadFilename = filenameMatch[1].replace(/['"]/g, '');
      }
    }
    
    const blob = await response.blob();
    
    // Create a blob URL and trigger download
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.download = downloadFilename; // Use extracted or provided filename
    a.href = blobUrl;
    document.body.appendChild(a);
    a.click();
    
    // Clean up after a short delay to ensure download starts
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    }, 100);
  } catch (error) {
    console.error('Download error:', error);
    throw error;
  }
}

