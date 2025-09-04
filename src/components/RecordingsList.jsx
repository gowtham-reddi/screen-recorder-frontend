import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function RecordingsList() {
  const [recordings, setRecordings] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/recordings`)
      .then((res) => res.json())
      .then(setRecordings)
      .catch((err) => console.error(err));
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-green-500">Uploaded Recordings</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recordings.map((rec) => (
          <div
            key={rec.id}
            className="bg-gray-900 rounded-2xl shadow-lg p-4 hover:scale-[1.02] transition-transform"
          >
            <h3 className="text-lg font-semibold truncate">{rec.title || rec.filename}</h3>
            <p className="text-sm text-gray-400 mb-2">
              {Math.round(rec.size / 1024)} KB •{" "}
              {new Date(rec.createdAt).toLocaleString()}
            </p>

            <video
              src={rec.url}
              controls
              className="w-full rounded-lg mb-3"
            />

            <div className="flex justify-between">
              <a
                href={rec.url}
                download={rec.filename}
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm"
              >
                Download
              </a>
              <a
                href={rec.url}
                target="_blank"
                rel="noreferrer"
                className="bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded-lg text-sm"
              >
                Open
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
