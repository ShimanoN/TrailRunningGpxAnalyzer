
import React, { useState, useCallback, useMemo } from 'react';
import { TrackPoint, AidStation, AnalysisResult, Settings } from './types';
import { parseGpx } from './services/gpxParser';
import { analyzeRoute } from './services/analyzer';
import { getCourseSummary } from './services/geminiService';

import Sidebar from './components/Sidebar';
import SummaryStats from './components/SummaryStats';
import SegmentTable from './components/SegmentTable';
import ElevationChart from './components/ElevationChart';
import { RunIcon, UploadIcon } from './components/Icons';


const App: React.FC = () => {
    const [fileName, setFileName] = useState<string | null>(null);
    const [trackPoints, setTrackPoints] = useState<TrackPoint[] | null>(null);
    const [aidStationText, setAidStationText] = useState<string>('');
    const [settings, setSettings] = useState<Settings>({ elevationThreshold: 0.5, smoothingWindow: 5 });
    
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const handleFileChange = async (file: File | null) => {
        if (!file) {
            setTrackPoints(null);
            setAnalysisResult(null);
            setError(null);
            setFileName(null);
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setError("File too large. Maximum size: 10MB");
            return;
        }
        
        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);

        try {
            const fileContent = await file.text();
            const parsedPoints = await parseGpx(fileContent);
            setTrackPoints(parsedPoints);
            setFileName(file.name);
        } catch (e: any) {
            setError(e.message);
            setTrackPoints(null);
        } finally {
            setIsLoading(false);
        }
    };

    const parsedAidStations = useMemo((): [AidStation[], string[]] => {
        const stations: AidStation[] = [];
        const warnings: string[] = [];
        const names = new Set<string>();

        if (!aidStationText) return [[], []];

        const maxDist = trackPoints ? trackPoints[trackPoints.length - 1].dist : Infinity;

        aidStationText.split('\n').forEach((line, index) => {
            const lineNum = index + 1;
            line = line.trim();
            if (!line) return;

            const parts = line.split(',').map(p => p.trim());
            if (parts.length !== 2) {
                warnings.push(`Line ${lineNum}: Expected 'Name, Distance(km)' format.`);
                return;
            }

            const [name, distStr] = parts;
            const dist = parseFloat(distStr);

            if (!name) {
                warnings.push(`Line ${lineNum}: Name cannot be empty.`);
                return;
            }
            if (names.has(name)) {
                 warnings.push(`Line ${lineNum}: Duplicate aid station name "${name}".`);
                return;
            }
            if (isNaN(dist)) {
                warnings.push(`Line ${lineNum}: Invalid distance "${distStr}".`);
                return;
            }
            if (dist <= 0) {
                warnings.push(`Line ${lineNum}: Distance must be positive.`);
                return;
            }
            if (trackPoints && dist >= maxDist) {
                 warnings.push(`Line ${lineNum}: Distance ${dist}km exceeds track total of ${maxDist.toFixed(2)}km.`);
                return;
            }

            stations.push({ name, dist });
            names.add(name);
        });

        stations.sort((a, b) => a.dist - b.dist);
        return [stations, warnings];
    }, [aidStationText, trackPoints]);


    const handleAnalyze = useCallback(async () => {
        if (!trackPoints) return;
        
        setIsLoading(true);
        setError(null);
        
        try {
            const [validStations] = parsedAidStations;
            const { summary, segments } = analyzeRoute(trackPoints, validStations, settings);

            const courseSummary = await getCourseSummary(summary, segments);

            setAnalysisResult({ summary, segments, courseSummary });
        } catch (e: any) {
            setError(e.message);
            setAnalysisResult(null);
        } finally {
            setIsLoading(false);
        }
    }, [trackPoints, parsedAidStations, settings]);

    const handleDownloadCsv = () => {
        if (!analysisResult) return;
        const headers = ["Segment", "Distance (km)", "Elev. Gain (m)", "Elev. Loss (m)", "Avg Grade (%)", "Start Elev (m)", "End Elev (m)"];
        const rows = analysisResult.segments.map(s => [
            s.name,
            s.segmentDist.toFixed(2),
            s.gain.toFixed(1),
            s.loss.toFixed(1),
            s.avgGrade.toFixed(1),
            s.startEle.toFixed(0),
            s.endEle.toFixed(0)
        ]);

        let csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        const csvFileName = `trail_segments_${fileName?.replace('.gpx', '') || 'analysis'}.csv`;
        link.setAttribute("download", csvFileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="flex flex-col md:flex-row min-h-screen bg-gray-900 font-sans">
            <Sidebar 
                onFileChange={handleFileChange}
                aidStationText={aidStationText}
                onAidStationTextChange={setAidStationText}
                settings={settings}
                onSettingsChange={setSettings}
                onAnalyze={handleAnalyze}
                warnings={parsedAidStations[1]}
                isAnalysisDisabled={!trackPoints || isLoading}
                fileName={fileName}
            />

            <main className="flex-1 p-4 md:p-8 overflow-auto">
                <header className="mb-6">
                    <h1 className="flex items-center gap-3 text-3xl font-bold text-cyan-400">
                        <RunIcon />
                        Trail Running GPX Analyzer
                    </h1>
                    <p className="text-gray-400 mt-1">Analyze trail segments, elevation profiles, and aid station splits.</p>
                </header>

                {error && <div className="bg-red-900 border border-red-700 text-red-200 p-4 rounded-lg mb-6">{error}</div>}

                {isLoading && (
                    <div className="flex flex-col items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-cyan-500"></div>
                        <p className="mt-4 text-lg">Processing GPX data...</p>
                    </div>
                )}

                {!isLoading && !analysisResult && (
                    <div className="flex flex-col items-center justify-center text-center bg-gray-800 p-10 rounded-lg border-2 border-dashed border-gray-700">
                        <UploadIcon />
                        <h2 className="mt-4 text-2xl font-semibold">Ready for Analysis</h2>
                        <p className="text-gray-400 mt-2 max-w-md">
                            Upload a GPX file, add your aid stations in the sidebar, and click "Analyze Route" to generate your detailed race plan.
                        </p>
                    </div>
                )}

                {analysisResult && (
                    <div className="space-y-8 animate-fade-in">
                        <SummaryStats data={analysisResult.summary} />

                        <div>
                            <h2 className="text-2xl font-bold text-gray-100 mb-2">AI Course Summary</h2>
                             <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 text-gray-300 italic">
                                "{analysisResult.courseSummary}"
                            </div>
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-gray-100 mb-4">Elevation Profile</h2>
                            <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                                {trackPoints && <ElevationChart trackPoints={trackPoints} aidStations={parsedAidStations[0]} />}
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-2xl font-bold text-gray-100">Segment Analysis</h2>
                                <button
                                    onClick={handleDownloadCsv}
                                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-lg transition-colors text-sm"
                                >
                                    Download CSV
                                </button>
                            </div>
                            <SegmentTable segments={analysisResult.segments} />
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;
