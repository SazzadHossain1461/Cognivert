import React, { useState, useRef } from 'react';
import { Upload, Download, FileText, Image as ImageIcon, File, X, Check, Zap, Shield, Sparkles, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { convertFile, downloadFile } from '../../services/api';

type ConversionType = 'image' | 'document' | 'none';

interface FileData {
  file: File;
  preview?: string;
}

export function FileConverter() {
  const [uploadedFile, setUploadedFile] = useState<FileData | null>(null);
  const [conversionType, setConversionType] = useState<ConversionType>('none');
  const [targetFormat, setTargetFormat] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionComplete, setConversionComplete] = useState(false);
  const [convertedFilename, setConvertedFilename] = useState<string>('');
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    const fileType = file.type;
    let type: ConversionType = 'none';
    
    if (fileType.startsWith('image/')) {
      type = 'image';
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedFile({ file, preview: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    } else {
      setUploadedFile({ file });
      if (fileType.includes('pdf') || fileType.includes('document') || fileType.includes('text')) {
        type = 'document';
      }
    }
    
    setConversionType(type);
    setTargetFormat('');
    setConversionComplete(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleConvert = async () => {
    if (!uploadedFile || !targetFormat) return;
    
    setIsConverting(true);
    setError('');
    
    try {
      const result = await convertFile(uploadedFile.file, targetFormat);
      setConvertedFilename(result.filename);
      setIsConverting(false);
      setConversionComplete(true);
    } catch (err) {
      setIsConverting(false);
      setError(err instanceof Error ? err.message : 'Conversion failed. Please try again.');
    }
  };

  const handleDownload = async () => {
    if (!convertedFilename) return;
    
    try {
      await downloadFile(convertedFilename);
    } catch (err) {
      setError('Download failed. Please try again.');
    }
  };

  const resetConverter = () => {
    setUploadedFile(null);
    setConversionType('none');
    setTargetFormat('');
    setConversionComplete(false);
    setIsConverting(false);
    setConvertedFilename('');
    setError('');
  };

  const imageFormats = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff'];
  const documentFormats = ['pdf', 'txt'];

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-pointer">
            <div className="p-2 bg-gradient-to-br from-violet-600 to-fuchsia-600 rounded-xl group-hover:rotate-12 transition-transform duration-300">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Cognivert
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#" className="text-gray-600 hover:text-violet-600 font-medium transition-colors" style={{ fontFamily: 'DM Sans, sans-serif' }}>Converter</a>
            <a href="#" className="text-gray-600 hover:text-violet-600 font-medium transition-colors" style={{ fontFamily: 'DM Sans, sans-serif' }}>Formats</a>
            <a href="#" className="text-gray-600 hover:text-violet-600 font-medium transition-colors" style={{ fontFamily: 'DM Sans, sans-serif' }}>Pricing</a>
            <Button className="bg-gray-900 border-0 hover:bg-gray-800 text-white rounded-full px-6">Get Pro</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden pt-20">
        {/* Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50"></div>
        
        {/* Decorative Elements */}
        <div className="absolute top-20 right-10 w-72 h-72 bg-purple-300/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-violet-300/20 rounded-full blur-3xl"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
          {/* Header */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-violet-100 rounded-full mb-6">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <span className="text-sm text-violet-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Powered by Advanced AI
              </span>
            </div>
            
            <h1 className="mb-6 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent" 
                style={{ fontFamily: 'Poppins, sans-serif', fontSize: '4rem', fontWeight: '800', lineHeight: '1.1' }}>
              Cognivert
              <br />
              <span className="text-3xl md:text-5xl text-gray-900 font-bold opacity-90">Universal File Conversion</span>
            </h1>
            
            <p className="text-xl text-gray-600 max-w-2xl mx-auto" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Transform your images and documents with precision. 
              Lightning-fast, secure, and always high quality.
            </p>
          </div>

          {/* Main Converter Card */}
          <Card className="max-w-4xl mx-auto p-8 md:p-12 shadow-2xl bg-white/80 backdrop-blur-sm border-0">
            {!uploadedFile ? (
              // Upload Area
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer ${
                  isDragging 
                    ? 'border-violet-500 bg-violet-50 scale-[1.02]' 
                    : 'border-gray-200 hover:border-violet-300 hover:bg-gray-50'
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileInputChange}
                  accept="image/*,.pdf,.doc,.docx,.txt,.md"
                />
                
                <div className="flex flex-col items-center gap-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-400 to-fuchsia-400 rounded-full blur-xl opacity-30"></div>
                    <div className="relative p-6 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-2xl">
                      <Upload className="w-12 h-12 text-white" />
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="mb-2" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.5rem', fontWeight: '700' }}>
                      Drop your file here
                    </h3>
                    <p className="text-gray-500" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      or click to browse from your device
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap justify-center gap-3 mt-2">
                    <span className="px-3 py-1 bg-violet-100 text-violet-700 rounded-full text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      Images
                    </span>
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      PDFs
                    </span>
                    <span className="px-3 py-1 bg-fuchsia-100 text-fuchsia-700 rounded-full text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      Documents
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              // Conversion Area
              <div className="space-y-8">
                {/* File Preview */}
                <div className="flex items-start gap-6 p-6 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl">
                  <div className="flex-shrink-0">
                    {uploadedFile.preview ? (
                      <img 
                        src={uploadedFile.preview} 
                        alt="Preview" 
                        className="w-24 h-24 object-cover rounded-xl shadow-md"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-xl flex items-center justify-center shadow-md">
                        {conversionType === 'document' ? (
                          <FileText className="w-12 h-12 text-white" />
                        ) : (
                          <File className="w-12 h-12 text-white" />
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="truncate mb-1" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.125rem', fontWeight: '600' }}>
                      {uploadedFile.file.name}
                    </h4>
                    <p className="text-sm text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      {(uploadedFile.file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetConverter}
                    className="flex-shrink-0 hover:bg-white/50"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Format Selection */}
                <div>
                  <label className="block mb-4" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.125rem', fontWeight: '600' }}>
                    Choose output format:
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {(conversionType === 'image' ? imageFormats : documentFormats).map((format) => (
                      <button
                        key={format}
                        onClick={() => setTargetFormat(format)}
                        className={`px-4 py-4 rounded-xl transition-all uppercase tracking-wider ${
                          targetFormat === format
                            ? 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/30 scale-105'
                            : 'bg-white border-2 border-gray-200 hover:border-violet-300 hover:shadow-md text-gray-700'
                        }`}
                        style={{ fontFamily: 'DM Sans, sans-serif', fontWeight: '600', fontSize: '0.875rem' }}
                      >
                        {format}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error Display */}
                {error && (
                  <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-red-700" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      {error}
                    </p>
                  </div>
                )}

                {/* Convert Button */}
                <div className="flex gap-4">
                  <Button
                    onClick={handleConvert}
                    disabled={!targetFormat || isConverting || conversionComplete}
                    className="flex-1 h-14 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white shadow-lg shadow-violet-500/30 rounded-xl disabled:opacity-50"
                    style={{ fontFamily: 'Poppins, sans-serif', fontWeight: '600', fontSize: '1rem' }}
                  >
                    {isConverting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        Converting...
                      </>
                    ) : conversionComplete ? (
                      <>
                        <Check className="w-5 h-5 mr-2" />
                        Converted Successfully!
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5 mr-2" />
                        Convert File
                      </>
                    )}
                  </Button>
                  
                  {conversionComplete && (
                    <Button
                      onClick={handleDownload}
                      className="h-14 px-8 bg-white border-2 border-violet-200 hover:bg-violet-50 text-violet-600 rounded-xl shadow-md"
                      style={{ fontFamily: 'Poppins, sans-serif', fontWeight: '600' }}
                    >
                      <Download className="w-5 h-5 mr-2" />
                      Download
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="mb-4 bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent" 
                style={{ fontFamily: 'Poppins, sans-serif', fontSize: '2.5rem', fontWeight: '800' }}>
              Why Choose Us
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Experience the fastest and most reliable file conversion service
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="p-8 text-center bg-white border-0 shadow-lg hover:shadow-2xl transition-all duration-300 rounded-2xl group">
              <div className="inline-flex p-4 bg-gradient-to-br from-violet-100 to-purple-100 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Zap className="w-8 h-8 text-violet-600" />
              </div>
              <h3 className="mb-3" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.375rem', fontWeight: '700' }}>
                Lightning Fast
              </h3>
              <p className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Convert your files in seconds with our optimized conversion engine
              </p>
            </Card>
            
            <Card className="p-8 text-center bg-white border-0 shadow-lg hover:shadow-2xl transition-all duration-300 rounded-2xl group">
              <div className="inline-flex p-4 bg-gradient-to-br from-fuchsia-100 to-pink-100 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Shield className="w-8 h-8 text-fuchsia-600" />
              </div>
              <h3 className="mb-3" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.375rem', fontWeight: '700' }}>
                Secure & Private
              </h3>
              <p className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Your files are processed securely and never stored on our servers
              </p>
            </Card>
            
            <Card className="p-8 text-center bg-white border-0 shadow-lg hover:shadow-2xl transition-all duration-300 rounded-2xl group">
              <div className="inline-flex p-4 bg-gradient-to-br from-purple-100 to-violet-100 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Sparkles className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="mb-3" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.375rem', fontWeight: '700' }}>
                High Quality
              </h3>
              <p className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Maintain the quality of your files with lossless conversion
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 text-center text-white">
            <div>
              <div className="mb-2" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '3rem', fontWeight: '800' }}>
                1M+
              </div>
              <p className="text-violet-100" style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '1.125rem' }}>
                Files Converted
              </p>
            </div>
            <div>
              <div className="mb-2" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '3rem', fontWeight: '800' }}>
                50+
              </div>
              <p className="text-violet-100" style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '1.125rem' }}>
                File Formats
              </p>
            </div>
            <div>
              <div className="mb-2" style={{ fontFamily: 'Poppins, sans-serif', fontSize: '3rem', fontWeight: '800' }}>
                99.9%
              </div>
              <p className="text-violet-100" style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '1.125rem' }}>
                Satisfaction Rate
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-gradient-to-br from-violet-600 to-fuchsia-600 rounded-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent" style={{ fontFamily: 'Poppins, sans-serif' }}>
              Cognivert
            </span>
          </div>
          <p className="text-gray-500 text-sm" style={{ fontFamily: 'DM Sans, sans-serif' }}>
            © {new Date().getFullYear()} Cognivert. All rights reserved. Built with precision.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">Twitter</a>
            <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">GitHub</a>
            <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">Status</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
