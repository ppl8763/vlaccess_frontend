import React, { useEffect, useState } from 'react';

function All_videos() {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const email = localStorage.getItem("userEmail");
        if (!email) {
            console.error("No email found in localStorage");
            setLoading(false);
            return;
        }

        console.log("Setting up SSE for summaries:", email);
        let eventSource;
        let retryCount = 0;
        const maxRetries = 5;

        const connectSSE = () => {
            if (eventSource) eventSource.close();

            console.log(`Connecting to summary SSE... (Attempt ${retryCount + 1})`);
            eventSource = new EventSource(`http://192.168.0.176:8000/videos/stream_summaries/${email}`);

            eventSource.onopen = () => {
                console.log("Summary SSE Connection opened");
                retryCount = 0;
                setLoading(false);
            };

            eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    setVideos(Array.isArray(data) ? data : []);
                    console.log("Summary SSE update received:", data);
                } catch (err) {
                    console.error("Error parsing summary SSE data:", err);
                }
            };

            eventSource.onerror = (err) => {
                console.error("Summary SSE connection error:", err);
                eventSource.close();

                if (retryCount < maxRetries) {
                    const timeout = Math.min(1000 * Math.pow(2, retryCount), 10000);
                    setTimeout(connectSSE, timeout);
                    retryCount++;
                } else {
                    console.error("Max summary SSE retries reached.");
                }
            };
        };

        connectSSE();

        return () => {
            if (eventSource) {
                console.log("Closing summary SSE connection");
                eventSource.close();
            }
        };
    }, []); // Runs once on mount

    if (loading) return <div className="p-10 text-center text-slate-500">Loading analysis...</div>;

    return (
        <div className="p-8 bg-slate-50 min-h-screen">
            <h1 className="text-2xl font-bold text-slate-800 mb-6">Process Summaries</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {videos.map((video, index) => (
                    <div key={index} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="flex justify-between items-start mb-4">
                            <h3 className="font-semibold text-slate-700 truncate w-40">
                                {video.video_source}
                            </h3>
                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-bold uppercase">
                                Processed
                            </span>
                        </div>

                        <div className="space-y-2">
                            {/* Rendering the counts object from your DeepStream summary */}
                            {video.counts && Object.entries(video.counts).map(([label, count]) => (
                                <div key={label} className="flex justify-between text-sm">
                                    <span className="text-slate-500 capitalize">{label}:</span>
                                    <span className="font-mono font-bold text-slate-800">{count}</span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-50 text-[10px] text-slate-400">
                            Updated: {new Date(video.timestamp).toLocaleString()}
                        </div>
                    </div>
                ))}
            </div>

            {videos.length === 0 && (
                <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                    <p className="text-slate-400">No processed videos found for this account.</p>
                </div>
            )}
        </div>
    );
}

export default All_videos;