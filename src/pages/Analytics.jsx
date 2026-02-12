import React, { useEffect, useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { BarChart3, Activity, Info } from "lucide-react"
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
    CartesianGrid,
    AreaChart,
    Area,
} from "recharts"
import { useParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]

export default function Analytics() {
    const userEmail = localStorage.getItem("userEmail")
    const { videoId } = useParams()

    const [aggregates, setAggregates] = useState({})
    const [historyMap, setHistoryMap] = useState({})
    const [activeLabel, setActiveLabel] = useState(null)

    // ==============================
    // SSE STREAM
    // ==============================
    useEffect(() => {
        if (!userEmail) return

        const es = new EventSource(
            `http://192.168.0.176:8000/videos/stream_summaries/${userEmail}`
        )

        es.onmessage = (e) => {
            try {
                const data = JSON.parse(e.data)
                if (!Array.isArray(data)) return

                const agg = {}
                const timeline = {}

                data.forEach((s) => {
                    if (!s.video_source?.includes(videoId)) return

                    // Aggregate totals
                    const totals = s.total_counts || {}
                    Object.entries(totals).forEach(([label, value]) => {
                        agg[label] = value
                    })

                    // Time history
                    const history = s.history || []

                    history.forEach((h) => {
                        const time = new Date(h.timestamp).toLocaleTimeString()

                        Object.entries(h.counts || {}).forEach(([label, value]) => {
                            if (!timeline[label]) timeline[label] = []

                            timeline[label].push({
                                time,
                                value,
                            })

                            // Keep last 60 points (prevents memory growth)
                            if (timeline[label].length > 60) {
                                timeline[label].shift()
                            }
                        })
                    })
                })

                setAggregates(agg)
                setHistoryMap(timeline)
            } catch (err) {
                console.error("SSE error", err)
            }
        }

        return () => es.close()
    }, [userEmail, videoId])

    // ==============================
    // Aggregate Chart Data
    // ==============================
    const chartData = useMemo(
        () =>
            Object.entries(aggregates).map(([name, value]) => ({
                name,
                value,
            })),
        [aggregates]
    )

    const totalDetections = chartData.reduce(
        (acc, curr) => acc + curr.value,
        0
    )

    // ==============================
    // Combined Timeline (ALL OBJECTS)
    // ==============================
    const combinedTimeline = useMemo(() => {
        const timeMap = {}

        Object.entries(historyMap).forEach(([label, entries]) => {
            entries.forEach(({ time, value }) => {
                if (!timeMap[time]) timeMap[time] = { time }
                timeMap[time][label] = value
            })
        })

        return Object.values(timeMap).sort(
            (a, b) =>
                new Date(`1970/01/01 ${a.time}`) -
                new Date(`1970/01/01 ${b.time}`)
        )
    }, [historyMap])

    if (chartData.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400 space-y-4">
                <Activity className="h-12 w-12 animate-pulse" />
                <p className="text-lg font-medium">
                    Waiting for real-time data for video: {videoId}...
                </p>
            </div>
        )
    }

    return (
        <div className="p-6 space-y-8 animate-in fade-in duration-700">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-4xl font-black tracking-tight flex items-center gap-3">
                        <BarChart3 className="h-8 w-8 text-blue-600" />
                        Intelligence Dashboard
                    </h2>
                    <p className="text-slate-500 mt-1">
                        Video ID:{" "}
                        <span className="font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                            {videoId}
                        </span>
                    </p>
                </div>

                <Badge
                    variant="outline"
                    className="border-emerald-200 bg-emerald-50 text-emerald-700 animate-pulse"
                >
                    ● Live Stream Active
                </Badge>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-blue-600 text-white border-none shadow-lg">
                    <CardContent className="pt-6">
                        <p className="text-blue-100 text-xs font-bold uppercase">
                            Total Detections
                        </p>
                        <h3 className="text-4xl font-black">{totalDetections}</h3>
                    </CardContent>
                </Card>

                {chartData.slice(0, 3).map((item) => (
                    <Card key={item.name} className="shadow-sm">
                        <CardContent className="pt-6">
                            <p className="text-slate-500 text-xs font-bold uppercase">
                                {item.name}
                            </p>
                            <h3 className="text-3xl font-bold">{item.value}</h3>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Aggregate Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* Bar Chart */}
                <Card className="shadow-xl border-none ring-1 ring-slate-200">
                    <CardHeader>
                        <CardTitle>Frequency Distribution</CardTitle>
                        <CardDescription>Object-wise totals</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar
                                    dataKey="value"
                                    fill="#2563eb"
                                    radius={[6, 6, 0, 0]}
                                    onMouseEnter={(d) => setActiveLabel(d.name)}
                                    onMouseLeave={() => setActiveLabel(null)}
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell
                                            key={index}
                                            fill={
                                                activeLabel === entry.name
                                                    ? "#1d4ed8"
                                                    : "#3b82f6"
                                            }
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Pie Chart */}
                <Card className="shadow-xl border-none ring-1 ring-slate-200">
                    <CardHeader>
                        <CardTitle>Percentage Composition</CardTitle>
                        <CardDescription>Relative object presence</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    dataKey="value"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={6}
                                    label={({ name, percent }) =>
                                        `${name} ${(percent * 100).toFixed(0)}%`
                                    }
                                >
                                    {chartData.map((_, index) => (
                                        <Cell
                                            key={index}
                                            fill={COLORS[index % COLORS.length]}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Combined Time-Series Graph */}
            <Card className="shadow-xl border-none ring-1 ring-slate-200">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-blue-600" />
                        Object Detections Over Time
                    </CardTitle>
                    <CardDescription>
                        All detected objects in one real-time graph
                    </CardDescription>
                </CardHeader>

                <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={combinedTimeline}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="time" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Legend />

                            {Object.keys(historyMap).map((label, index) => (
                                <Area
                                    key={label}
                                    type="monotone"
                                    dataKey={label}
                                    stroke={COLORS[index % COLORS.length]}
                                    fill={COLORS[index % COLORS.length]}
                                    fillOpacity={0.15}
                                    strokeWidth={2}
                                    dot={false}
                                />
                            ))}
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Info */}
            <div className="bg-slate-50 p-4 rounded-xl border flex gap-3">
                <Info className="h-5 w-5 text-slate-400 mt-0.5" />
                <p className="text-sm text-slate-600">
                    Charts update automatically as new video segments are processed.
                    All objects are visualized together in a unified timeline.
                </p>
            </div>
        </div>
    )
}
