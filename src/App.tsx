import React, { useRef, useState } from 'react';
import Hls from 'hls.js';

const SAMPLE_STREAMS: { label: string; url: string }[] = [
  // Add live stream URLs here, e.g.:
  // { label: 'Channel 1', url: 'https://example.com/stream.m3u8' },
];

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [streamUrl, setStreamUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [error, setError] = useState('');

  const loadStream = (rawUrl: string) => {
    const url = rawUrl.trim();
    if (!url) return;

    setError('');
    setStreamUrl(url);

    const proxied = `/api/proxy?url=${encodeURIComponent(url)}`;
    const video = videoRef.current;
    if (!video) return;

    // Tear down any existing HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (Hls.isSupported()) {
      const hls = new Hls();
      hlsRef.current = hls;
      hls.loadSource(proxied);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setError(`Stream error: ${data.details}`);
        }
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS (Safari)
      video.src = proxied;
      video.play().catch(() => {});
    } else {
      setError('HLS is not supported in this browser.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadStream(inputUrl);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center px-4 py-10">
      {/* Header */}
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-yellow-400">
          ⚽ FIFA World Cup Live TV
        </h1>
        <p className="mt-2 text-gray-400 text-sm">
          Watch live matches via HLS streams
        </p>
      </header>

      {/* Stream URL input */}
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl flex gap-2 mb-6"
      >
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          placeholder="Paste an M3U8 stream URL…"
          className="flex-1 rounded-lg bg-gray-800 border border-gray-700 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
        />
        <button
          type="submit"
          className="rounded-lg bg-yellow-400 text-gray-950 font-semibold px-5 py-2 text-sm hover:bg-yellow-300 transition-colors"
        >
          Watch
        </button>
      </form>

      {/* Preset channels */}
      {SAMPLE_STREAMS.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6 justify-center">
          {SAMPLE_STREAMS.map((s) => (
            <button
              key={s.url}
              onClick={() => {
                setInputUrl(s.url);
                loadStream(s.url);
              }}
              className={`rounded-full px-4 py-1 text-sm border transition-colors ${
                streamUrl === s.url
                  ? 'bg-yellow-400 text-gray-950 border-yellow-400'
                  : 'border-gray-600 text-gray-300 hover:border-yellow-400 hover:text-yellow-400'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="w-full max-w-3xl mb-4 rounded-lg bg-red-900/60 border border-red-700 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Video player */}
      <div className="w-full max-w-3xl rounded-xl overflow-hidden shadow-2xl bg-black aspect-video">
        <video
          ref={videoRef}
          controls
          className="w-full h-full"
          playsInline
        />
      </div>

      <footer className="mt-10 text-gray-600 text-xs">
        Streams are proxied through <code>/api/proxy</code> to bypass CORS restrictions.
      </footer>
    </div>
  );
}

export default App;
