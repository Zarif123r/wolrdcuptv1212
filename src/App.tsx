import { useState } from 'react';
import { Tv, Radio, Globe } from 'lucide-react';

export default function App() {
  const [streamUrl, setStreamUrl] = useState('');
  const [inputValue, setInputValue] = useState('');

  const handleLoad = () => {
    if (inputValue.trim()) {
      setStreamUrl(`/api/proxy?url=${encodeURIComponent(inputValue.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center gap-3">
        <Globe className="text-green-400 w-7 h-7" />
        <h1 className="text-xl font-bold tracking-tight">
          FIFA World Cup <span className="text-green-400">Live TV</span>
        </h1>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-red-400 font-semibold uppercase tracking-widest">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          Live
        </span>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="text-center space-y-3 max-w-lg">
          <Tv className="mx-auto w-16 h-16 text-green-400 opacity-80" />
          <h2 className="text-3xl font-extrabold">Watch Live Streams</h2>
          <p className="text-gray-400 text-sm leading-relaxed">
            Enter an HLS (.m3u8) or MPEG-TS stream URL below. The stream is
            proxied through the server to bypass CORS restrictions.
          </p>
        </div>

        {/* Stream URL input */}
        <div className="w-full max-w-xl flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLoad()}
            placeholder="https://example.com/stream.m3u8"
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={handleLoad}
            className="bg-green-500 hover:bg-green-400 transition-colors text-black font-semibold px-5 py-2.5 rounded-lg text-sm"
          >
            Load
          </button>
        </div>

        {/* Player placeholder */}
        {streamUrl ? (
          <div className="w-full max-w-3xl aspect-video bg-black rounded-xl overflow-hidden border border-gray-800 flex items-center justify-center">
            <p className="text-gray-500 text-sm">
              Stream player coming soon — proxied URL ready at:{' '}
              <code className="text-green-400 break-all">{streamUrl}</code>
            </p>
          </div>
        ) : (
          <div className="w-full max-w-3xl aspect-video bg-gray-900 rounded-xl border border-dashed border-gray-700 flex items-center justify-center">
            <p className="text-gray-600 text-sm">No stream loaded</p>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-gray-700 py-4">
        FIFA World Cup Live TV &mdash; powered by HLS.js &amp; MPEG-TS
      </footer>
    </div>
  );
}
