import React, { useRef, useState, useEffect } from 'react';
import { uploadRecording } from '../api';

function formatTime(s) {
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function Recorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('');
  const [mimeType, setMimeType] = useState('video/webm');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mixedStreamRef = useRef(null);

  // Cleanup timers, streams, and object URLs
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mixedStreamRef.current?.getTracks().forEach(t => t.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function start() {
    try {
      setStatus('');
      setBlob(null);
      setPreviewUrl('');
      setSeconds(0);

      // Tab + system audio
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser' },
        audio: true,
      });

      // Mic audio
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Mix audio tracks (tab + mic)
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      const sources = [];

      if (displayStream.getAudioTracks().length) {
        sources.push(ctx.createMediaStreamSource(displayStream));
      }
      sources.push(ctx.createMediaStreamSource(micStream));
      sources.forEach(src => src.connect(dest));

      // Build final stream
      const finalStream = new MediaStream();
      const videoTrack = displayStream.getVideoTracks()[0];
      if (videoTrack) finalStream.addTrack(videoTrack);
      dest.stream.getAudioTracks().forEach(t => finalStream.addTrack(t));
      mixedStreamRef.current = finalStream;

      const preferred = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';

      const mr = new MediaRecorder(finalStream, {
        mimeType: preferred,
        bitsPerSecond: 3_000_000,
      });
      setMimeType(preferred);
      chunksRef.current = [];

      mr.ondataavailable = e => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: preferred });
        setBlob(b);
        const url = URL.createObjectURL(b);
        setPreviewUrl(url);

        // stop streams
        displayStream.getTracks().forEach(t => t.stop());
        micStream.getTracks().forEach(t => t.stop());
        dest.stream.getTracks().forEach(t => t.stop());
        ctx.close();
        mixedStreamRef.current = null;
      };

      mr.start(1000);
      mediaRecorderRef.current = mr;
      setRecording(true);

      // 3-min timer cap
      timerRef.current = setInterval(() => {
        setSeconds(prev => {
          if (prev + 1 >= 180) {
            stop();
            return 180;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setStatus('Permission denied or error starting recording.');
    }
  }

  function stop() {
    clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function handleUpload() {
    if (!blob) return;
    try {
      setStatus('Uploading...');
      const filename = `recording_${Date.now()}.webm`;
      const file = new File([blob], filename, { type: mimeType });
      const res = await uploadRecording(file, title || filename);
      setStatus(`Uploaded ✔ (id: ${res.id})`);
    } catch (e) {
      console.error(e);
      setStatus(`Upload failed: ${e.message}`);
    }
  }

  function handleDownload() {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = (title?.trim() || 'recording') + '.webm';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <div className="card">
      <div className="row">
        <button onClick={start} disabled={recording}>Start</button>
        <button onClick={stop} disabled={!recording}>Stop</button>
        <div className="timer" aria-live="polite">{formatTime(seconds)} / 03:00</div>
      </div>

      <div className="row" style={{ marginTop: '1rem' }}>
        <input
          className="input"
          placeholder="Title (optional)"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
      </div>

      {blob && (
        <>
          <div style={{ marginTop: '1rem' }}>
            <video controls src={previewUrl} className="w-full rounded" />
          </div>
          <div className="row" style={{ marginTop: '1rem' }}>
            <button onClick={handleDownload}>Download</button>
            <button onClick={handleUpload}>Upload</button>
            <span className="small" role="status">{status}</span>
          </div>
        </>
      )}

      <p className="small" style={{ marginTop: '.75rem' }}>
        Tip: Choose a Chrome “Tab” and tick “Share tab audio” on the picker to capture tab sound. Mic is mixed in.
      </p>
    </div>
  );
}
