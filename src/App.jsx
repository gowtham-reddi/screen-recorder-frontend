import React from 'react';
import Recorder from './components/Recorder';
import RecordingsList from './components/RecordingsList';
import './styles.css';

export default function App() {
  return (
    <div className="container">
      <h1>Screen Recorder (Tab + Mic)</h1>
      <p className="small">Max 3 minutes per recording. Works best in Chrome.</p>
      <Recorder />
      <div style={{ height: 24 }} />
      <RecordingsList />
    </div>
  );
}
