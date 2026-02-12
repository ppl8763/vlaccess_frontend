import React, { useState, useEffect } from "react"
import LocationPicker from "./LocationPicker.jsx"
import {
  Plus, Video, MapPin, Clock, BarChart3, Globe,
  ChevronRight, ChevronDown, FileVideo, AlertCircle,
  Database, RefreshCcw,
  Quote
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "react-router-dom"


function Home() {
  const timeOptions = ["Morning", "Afternoon", "Evening", "Night"]
  const userEmail = localStorage.getItem("userEmail")

  console.log({ "userEmail": userEmail })

  // --- STATE ---//
  const [allVideos, setAllVideos] = useState([])
  const [allVideosLoading, setAllVideosLoading] = useState(false)
  const [videoPath, setVideoPath] = useState("")
  const [latitude, setLatitude] = useState("")
  const [longitude, setLongitude] = useState("")
  const [timeOfDay, setTimeOfDay] = useState("")
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [pendingVideos, setPendingVideos] = useState([])
  const [tableLoading, setTableLoading] = useState(true)
  const [expandedRows, setExpandedRows] = useState(new Set())

  const navigate = useNavigate();

  const fetchPendingVideos = async () => {
    try {
      const email = userEmail
      if (!email)
        return
      const res = await fetch(`http://192.168.0.176:8000/videos/get/${email}`)
      const data = await res.json()
      setPendingVideos(Array.isArray(data) ? data : [])
      console.log("Fetched videos:", data)
    } catch (err) {
      console.error("Failed to load videos", err)
    } finally {
      setTableLoading(false)
    }
  }

  const fetchAllVideos = async () => {
    try {
      setAllVideosLoading(true)
      const ppl = localStorage.getItem("userEmail")
      if (!ppl) return

      const res = await fetch(
        `http://192.168.0.176:8000/videos/all_videos/${ppl}`,
        { method: "GET", headers: { "Content-Type": "application/json" } }
      )

      const data = await res.json()
      console.log(data)
      setAllVideos(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error("Error fetching processed videos", err)
    } finally {
      setAllVideosLoading(false)
    }
  }

  const [lastUpdate, setLastUpdate] = useState(null)
  const [summaries, setSummaries] = useState({}) // video_source (basename) -> summary doc

  useEffect(() => {
    if (!userEmail) return;

    console.log("Setting up real-time streams for:", userEmail);
    localStorage.setItem("userEmail", userEmail);

    // Initial fetch
    fetchPendingVideos();

    let videoES;
    let summaryES;
    let retryCount = 0;
    const maxRetries = 5;

    const connect = () => {
      if (videoES) videoES.close();
      if (summaryES) summaryES.close();
      console.log(`Connecting to streams (Attempt ${retryCount + 1})`);
      videoES = new EventSource(`http://192.168.0.176:8000/videos/stream/${userEmail}`);
      summaryES = new EventSource(`http://192.168.0.176:8000/videos/stream_summaries/${userEmail}`);
      console.log(summaryES)
      videoES.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          setPendingVideos(Array.isArray(data) ? data : []);
          setTableLoading(false);
          setLastUpdate(new Date());
        } catch (err) { console.error("Video SSE error", err); }
      };

      summaryES.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          console.log(data)
          if (Array.isArray(data)) {
            const map = {};
            data.forEach(s => {
              const basename = s.video_source.split('/').pop();
              map[basename] = s;
            });
            setSummaries(map);

          }
        } catch (err) { console.error("Summary SSE error", err); }
      };
      console.log(pendingVideos)
      const onError = () => {
        if (videoES) videoES.close();
        if (summaryES) summaryES.close();
        if (retryCount < maxRetries) {
          const timeout = Math.min(1000 * Math.pow(2, retryCount), 10000);
          setTimeout(connect, timeout);
          retryCount++;
        }
      };

      videoES.onerror = onError;
      summaryES.onerror = onError;
    };

    connect();

    return () => {
      if (videoES) videoES.close();
      if (summaryES) summaryES.close();
    }
  }, [userEmail])

  const toggleRow = (videoId) => {
    const newExpandedRows = new Set(expandedRows)

    if (newExpandedRows.has(videoId)) {
      newExpandedRows.delete(videoId)
    } else {
      newExpandedRows.add(videoId)

      // fetch summaries only once
      if (allVideos.length === 0) {
        fetchAllVideos()
      }
    }

    setExpandedRows(newExpandedRows)
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    const payload = {
      video_path: videoPath,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      time_of_day: timeOfDay,
      email: userEmail
    }
    console.log(payload)
    try {
      const response = await fetch("http://192.168.0.176:8000/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        setOpen(false)
        setVideoPath(""); setLatitude(""); setLongitude(""); setTimeOfDay("")
        fetchPendingVideos()
      } else {
        alert("Error: Server rejected the data.")
      }
    } catch (error) {
      alert("Error: Connection to server failed.")
    } finally {
      setLoading(false)
    }
  }
  const totalChunks = pendingVideos.reduce((acc, curr) => acc + (curr.chunks?.length || 0), 0)
  const uniqueLocations = new Set(pendingVideos.map(v => `${v.latitude},${v.longitude}`)).size
  console.log(pendingVideos)
  const queue = pendingVideos.filter(v => v.status == "PENDING").length
  console.log(queue)
  const PROCESSING = pendingVideos.filter(v => v.status == "PROCESSING").length
  console.log(PROCESSING)
  const DONE = pendingVideos.filter(v => v.status == "DONE").length
  console.log(DONE)
  const statusColors = {
    DONE: 'text-green-700',
    PENDING: 'text-gray-500',
    PROCESSING: 'text-yellow-500'
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-700 px-1">

      {/* 1. TOP HEADER & ACTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Video Pipeline</h2>
          <p className="text-slate-500">Monitor uploads and coordinate chunk processing.</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={fetchPendingVideos} disabled={tableLoading}>
            <RefreshCcw className={`h-4 w-4 ${tableLoading ? 'animate-spin' : ''}`} />
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="shadow-lg bg-blue-600 hover:bg-blue-700">
                <Plus className="mr-2 h-4 w-4" /> Upload Your File
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-[450px]">
              <DialogHeader>
                <DialogTitle>Add New Geospatial Video</DialogTitle>
                <DialogDescription>Enter metadata and location for processing.</DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-6 py-4">
                <div className="space-y-2">
                  <Label htmlFor="video-path" className="flex items-center gap-2">
                    <Video className="h-4 w-4 text-blue-500" /> Source Path
                  </Label>
                  <Input
                    id="video-path"
                    placeholder="/mnt/storage/raw_clips/001.mp4"
                    value={videoPath}
                    onChange={(e) => setVideoPath(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4 text-red-500" /> Latitude
                    </Label>
                    <Input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="0.0000"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium">Longitude</Label>
                    <Input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="0.0000"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setMapOpen(true)}
                >
                  <Globe className="h-4 w-4 text-green-600" /> Pick Location from Map
                </Button>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2 font-medium">
                    <Clock className="h-4 w-4 text-orange-500" /> Recording Time
                  </Label>
                  <Select value={timeOfDay} onValueChange={setTimeOfDay} required>
                    <SelectTrigger><SelectValue placeholder="Identify period" /></SelectTrigger>
                    <SelectContent>
                      {timeOptions.map((item) => (
                        <SelectItem key={item} value={item}>{item}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <DialogFooter className="pt-4 border-t">
                  <DialogClose asChild><Button type="button" variant="ghost">Discard</Button></DialogClose>
                  <Button type="submit" disabled={loading}>{loading ? "Registering..." : "Start Process"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* 2. LIVE STATISTICS */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-slate-500 uppercase">PENDING</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{queue}</div></CardContent></Card>
        <Card className="border shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-slate-500 uppercase">Processing</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{PROCESSING}</div></CardContent></Card>
        <Card className="border shadow-sm"><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-slate-500 uppercase">Done</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{DONE}</div></CardContent></Card>
      </div>

      {/* 3. SCROLLABLE COLLAPSIBLE TABLE */}
      <Card className="border shadow-md overflow-hidden bg-white rounded-xl">
        <CardHeader className="border-b bg-slate-50/40">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-xl flex items-center gap-2">
                <Clock className="h-5 w-5 text-orange-500" /> Active Queue
              </CardTitle>
              <CardDescription>
                Click a row to expand segment-level details.
                {lastUpdate && <span className="ml-2 text-blue-500 text-[10px]">Updated: {lastUpdate.toLocaleTimeString()}</span>}
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-white px-3 py-1 text-slate-600 shadow-sm font-mono">Live Status</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {tableLoading ? (
            <div className="p-20 text-center text-slate-400"><RefreshCcw className="h-8 w-8 animate-spin mx-auto mb-4" />Loading...</div>
          ) : pendingVideos.length === 0 ? (
            <div className="p-20 text-center">No active processes found.</div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
              <table className="w-full text-sm border-separate border-spacing-0">
                <thead className="text-slate-600 text-left font-semibold uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm px-6 py-4 border-b"></th>
                    <th className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm px-6 py-4 border-b">Video Identifier</th>
                    <th className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm px-6 py-4 border-b">Structure</th>
                    <th className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm px-6 py-4 border-b">Status</th>
                    <th className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-sm px-6 py-4 border-b">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingVideos.map((video) => {
                    const isExpanded = expandedRows.has(video._id)
                    return (
                      <React.Fragment key={video._id}>
                        <tr className={`cursor-pointer transition-all ${isExpanded ? "bg-blue-50/40" : "hover:bg-slate-50"}`} onClick={() => toggleRow(video._id)}>
                          <td className="px-6 py-5 text-center">{isExpanded ? <ChevronDown className="h-5 w-5 text-blue-600" /> : <ChevronRight className="h-5 w-5 text-slate-300" />}</td>
                          <td className="px-6 py-5 font-mono text-xs font-bold text-slate-800">{video.video_id}</td>
                          <td className="px-6 py-5"><Badge variant="secondary">{video.total_chunks} Chunks</Badge></td>
                          <td className={`px-6 py-5 font-bold ${statusColors[video.status]}`}>{video.status}</td>
                          <td className="px-6 py-5 text-slate-500 text-xs">{new Date(video.created_at).toLocaleString()}</td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/40">
                            <td colSpan={5} className="px-8 pb-6 pt-0">
                              <div className="rounded-lg border bg-white shadow-inner overflow-hidden animate-in slide-in-from-top-2 duration-300">
                                {/* 1. GLOBAL ANALYSIS CARD */}
                                {(() => {
                                  const videoCounts = {};

                                  Object.values(summaries).forEach((summ) => {
                                    // Match summary to this video
                                    if (summ.video_source !== video._id) return;

                                    const totals = summ.total_counts || {};

                                    Object.entries(totals).forEach(([label, count]) => {
                                      if (label === "no_objects") return; // optional: hide this
                                      videoCounts[label] = count;
                                    });
                                  });


                                  if (Object.keys(videoCounts).length === 0) return null;

                                  return (
                                    <Card className="mb-6 bg-blue-50/40 border-blue-100 shadow-sm animate-in zoom-in-95 duration-500">
                                      <CardContent className="pt-6 pb-6">
                                        <div className="flex items-center justify-between mb-4">
                                          <div className="flex items-center gap-2 text-blue-700 font-bold">
                                            <BarChart3 className="h-5 w-5" />
                                            <span>Real-Time Aggregated Analysis</span>
                                          </div>
                                          <Badge className="bg-blue-600 text-[10px] uppercase tracking-wider">
                                            Live Metrics
                                          </Badge>
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                          {Object.entries(videoCounts).map(([label, count]) => (
                                            <div
                                              key={label}
                                              className="bg-white p-3 rounded-lg border border-blue-100 shadow-sm"
                                            >
                                              <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">
                                                {label}
                                              </div>
                                              <div className="text-2xl font-black text-blue-600 font-mono">
                                                {count}
                                              </div>
                                            </div>
                                          ))}
                                        </div>

                                        <Button
                                          variant="outline"
                                          className="gap-2 mt-4"
                                          onClick={() => navigate(`/analytics/${video._id}`)}
                                        >
                                          <BarChart3 className="h-4 w-4" />
                                          View Full Analytics
                                        </Button>
                                      </CardContent>
                                    </Card>
                                  );
                                })()}


                                {/* 2. CHUNKS LIST */}
                                <div className="rounded-lg border bg-white shadow-inner overflow-hidden">
                                  <div className="grid grid-cols-4 bg-slate-100/50 px-4 py-2 border-b text-[10px] font-bold text-slate-500 tracking-widest">
                                    <div className="col-span-2">Segment Path</div>
                                    <div>Duration</div>
                                    <div className="text-right">Stage</div>
                                  </div>
                                  {video.chunks?.map((chunk) => (
                                    <div key={chunk._id} className="grid grid-cols-4 px-4 py-3 border-b border-slate-50 items-center text-xs hover:bg-slate-50">
                                      <div className="col-span-2 flex items-center gap-2 truncate font-mono text-slate-600">
                                        <FileVideo className="h-3.5 w-3.5 text-blue-400" />
                                        {chunk.chunk_path}
                                      </div>
                                      <div className="text-slate-500">{chunk.end_sec - chunk.start_sec}s</div>
                                      <div className="text-right">
                                        <Badge className={`border-none ${chunk.status === 'DONE' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'}`}>
                                          {chunk.status}
                                        </Badge>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. SEPARATE DIALOG FOR MAP PICKER */}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden">
          <div className="h-[500px] w-full relative">
            <LocationPicker
              onSelect={(lat, lng) => {
                // Now lat and lng are individual numbers, so .toFixed() will work
                setLatitude(lat.toFixed(6));
                setLongitude(lng.toFixed(6));
                setMapOpen(false);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default Home