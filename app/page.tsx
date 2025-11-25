// app/page.tsx
'use client';

import { useState } from 'react';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'application/pdf'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Please upload a valid file (JPEG, PNG, BMP, or PDF). Note: HEIC is not supported.');
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (selectedFile.size > maxSize) {
      setError('File size must be less than 10MB');
      return;
    }

    setFile(selectedFile);
    setError(null);

    // Create preview (only for images, not PDF)
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null); // PDF, no preview
    }
  };

  // Handle document upload and verification
  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setStatus('Authenticating...');

    try {
      // Step 1: Get access token
      setStatus('Step 1/3: Getting access token...');
      const authResponse = await fetch('/api/auth', {
        method: 'POST',
      });
      const authData = await authResponse.json();

      if (!authData.success) {
        throw new Error(authData.error || 'Authentication failed');
      }

      const token = authData.token;

      // Step 2: Upload document and start journey (PREFILL MODE)
      setStatus('Step 2/3: Uploading document and starting verification...');
      const uploadFormData = new FormData();
      uploadFormData.append('token', token);
      uploadFormData.append('file', file);

      const uploadResponse = await fetch('/api/journey/upload', {
        method: 'POST',
        body: uploadFormData,
      });
      const uploadData = await uploadResponse.json();

      if (!uploadData.success) {
        throw new Error(uploadData.error || 'Failed to upload document');
      }

      const instanceId = uploadData.instanceId;

      // Step 3: Poll for results
      setStatus('Step 3/3: Processing verification...');

      let attempts = 0;
      const maxAttempts = 15;

      const pollStatus = async (): Promise<void> => {
        attempts++;

        const statusResponse = await fetch('/api/journey/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, instanceId }),
        });
        const statusData = await statusResponse.json();

        if (!statusData.success) {
          throw new Error(statusData.error || 'Failed to check status');
        }

        const journeyState = statusData.state;
        console.log('Journey state:', journeyState);
        console.log('Status:', journeyState.status);

        // Check if journey is complete
        if (journeyState.status === 'Completed' || journeyState.status === 'COMPLETE' || journeyState.status === 'Complete' || journeyState.outcome) {
          setStatus(' Document verification complete');
          setResult(journeyState);
          setLoading(false);
          return;
        }

        // Continue polling if not complete
        if (attempts < maxAttempts) {
          setStatus(`Step 3/3: Processing verification (${attempts}/${maxAttempts})... [Status: ${journeyState.status}]`);
          setTimeout(pollStatus, 2000); // Wait 2 seconds
        } else {
          setStatus('⏱️ Verification is taking longer than expected.');
          setResult(journeyState); // Show the result even if not complete
          setLoading(false);
        }
      };

      await pollStatus();

    } catch (err: any) {
      setError(err.message || 'An error occurred during verification');
      setStatus('');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Document Verification Demo
          </h1>
          <p className="text-gray-600">
            Upload an ID document to verify identity using GBG GO API (Prefill Mode)
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-lg shadow-xl p-8">

          {/* File Upload Section */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload ID Document
            </label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              disabled={loading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-indigo-50 file:text-indigo-700
                hover:file:bg-indigo-100
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <p className="mt-2 text-xs text-gray-500">
              Supported: JPEG, PNG, BMP, PDF • Max size: 10MB • HEIC not supported
            </p>
          </div>

          {/* Preview Section */}
          {preview && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preview
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <img
                  src={preview}
                  alt="Document preview"
                  className="max-w-full h-auto mx-auto max-h-96 rounded"
                />
              </div>
            </div>
          )}

          {file && !preview && (
            <div className="mb-6">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-sm text-gray-700">
                  📄 {file.name} ({(file.size / 1024).toFixed(2)} KB)
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              <p className="font-medium">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Status Message */}
          {status && (
            <div className="mb-6 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded">
              <p className="text-sm">{status}</p>
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold
              hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed
              transition-colors duration-200"
          >
            {loading ? 'Processing...' : 'Verify Document'}
          </button>

          {/* Results Section */}
          {result && (
            <div className="mt-8 border-t pt-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Verification Results
              </h2>

              {/* Outcome */}
              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Outcome</p>
                <p className="text-lg font-bold text-indigo-600">
                  {result.outcome || 'Processing'}
                </p>
              </div>

              {/* Status */}
              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Status</p>
                <p className="text-lg">{result.status}</p>
              </div>

              {/* Extracted Data */}
              {result.context?.subject && (
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Extracted Information
                  </p>
                  <pre className="text-xs bg-white p-3 rounded border overflow-auto max-h-64">
                    {JSON.stringify(result.context.subject, null, 2)}
                  </pre>
                </div>
              )}

              {/* Full Response */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                  View Full Response
                </summary>
                <pre className="mt-2 text-xs bg-gray-50 p-4 rounded border overflow-auto max-h-96">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>

        {/* Info Footer */}
        <div className="mt-6 text-center text-sm text-gray-600">
          <p>This demo uses GBG GO API in prefill mode</p>
          <p className="mt-1">Never upload real documents in a test environment</p>
        </div>
      </div>
    </div>
  );
}
