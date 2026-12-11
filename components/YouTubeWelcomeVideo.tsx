'use client';

import { useRef, useState } from 'react';

const VIDEO_ID = 'p84-tBE0Ab8';
const EMBED_URL = `https://www.youtube.com/embed/${VIDEO_ID}?autoplay=0&loop=1&playlist=${VIDEO_ID}&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&enablejsapi=1&rel=0`;

type YouTubeCommand = 'playVideo' | 'pauseVideo' | 'unMute';

export default function YouTubeWelcomeVideo() {
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  function sendCommand(command: YouTubeCommand) {
    playerRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: command, args: [] }), 'https://www.youtube.com');
  }

  function togglePlayback() {
    if (!hasStarted) {
      sendCommand('unMute');
      sendCommand('playVideo');
      setHasStarted(true);
      setIsPlaying(true);
      return;
    }

    const nextIsPlaying = !isPlaying;
    sendCommand(nextIsPlaying ? 'playVideo' : 'pauseVideo');
    setIsPlaying(nextIsPlaying);
  }

  return (
    <div className="glass mx-auto w-full max-w-[24rem] overflow-hidden rounded-[1.75rem] p-2 sm:p-3">
      <iframe
        ref={playerRef}
        className="pointer-events-none aspect-[9/16] w-full rounded-[1.25rem] bg-black"
        src={EMBED_URL}
        title="A quick message from Aaditya about your consultation"
        tabIndex={-1}
        aria-hidden="true"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture"
      />
      <button
        type="button"
        onClick={togglePlayback}
        className="primary-button mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 text-sm font-bold focus-visible:outline-none"
        aria-label={!hasStarted ? 'Start welcome video with sound' : isPlaying ? 'Pause welcome video' : 'Resume welcome video'}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          {isPlaying ? <path d="M7 5h3v14H7V5Zm7 0h3v14h-3V5Z" /> : <path d="M8 5.4v13.2c0 .78.85 1.26 1.52.86l10.1-6.6a1 1 0 0 0 0-1.72l-10.1-6.6A1 1 0 0 0 8 5.4Z" />}
        </svg>
        {!hasStarted ? 'Start Video' : isPlaying ? 'Pause Video' : 'Resume Video'}
      </button>
    </div>
  );
}
