
import React, { useState, useCallback, useEffect } from 'react';
import { marked } from 'marked';
import { TrackPoint, AidStation, AnalysisResult, Settings, SegmentData, Language } from './types';
import { parseGpx, parseAidStationCsv } from './services/gpxParser';
import { analyzeRoute, generateStrategicSummary } from './services/analyzer';
import { useTranslations } from './hooks/useTranslations';

import Sidebar from './components/Sidebar';
import SummaryStats from './components/SummaryStats';
import SegmentTable from './components/SegmentTable';
import ElevationChart from './components/ElevationChart';
import { RunIcon, DownloadIcon, AlertIcon } from './components/Icons';

const App: React.FC = () => {
    const { language, setLanguage, t } = useTranslations();

    // Input state
    const [gpxFile, setGpxFile] = useState<File | null>(null);
    const [trackPoints, setTrackPoints] = useState<TrackPoint[] | null>(null);
    
    const [aidStationInputMethod, setAidStationInputMethod] = useState<'manual' | 'csv'>('manual');
    const [aidStationText, setAidStationText] = useState<string>('');
    const [aidStationFile, setAidStationFile] = useState<File | null>(null);

    // Derived/processed state
    const [stations, setStations] = useState<AidStation[]>([]);
    const [stationWarnings, setStationWarnings] = useState<string[]>([]);
    const [settings, setSettings] = useState<Settings>({ elevationThreshold: 1.0, smoothingWindow: 5 });

    // Output state
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (aidStationInputMethod === 'manual') {
            const [parsedStations, warnings] = parseAidStationCsv(aidStationText);
            setStations(parsedStations);
            setStationWarnings(warnings);
        }
    }, [aidStationText, aidStationInputMethod]);

    const handleGpxFileChange = useCallback(async (file: File | null) => {
        setGpxFile(file);
        setTrackPoints(null);
        setAnalysisResult(null);
        setError(null);
        if (!file) return;

        setIsLoading(true);
        try {
            const gpxString = await file.text();
            const points = await parseGpx(gpxString);
            setTrackPoints(points);
        } catch (e: any) {
            setError(e.message || t('error_gpx_parse'));
        } finally {
            setIsLoading(false);
        }
    }, [t]);
    
    const handleAidStationFileChange = useCallback(async (file: File | null) => {
        setAidStationFile(file);
        if (file) {
            try {
                const text = await file.text();
                const [parsedStations, warnings] = parseAidStationCsv(text);
                setStations(parsedStations);
                setStationWarnings(warnings);
            } catch (e: any) {
                setStationWarnings([t('error_csv_read')]);
                setStations([]);
            }
        } else {
            setStations([]);
            setStationWarnings([]);
        }
    }, [t]);

    const handleAnalyze = useCallback(async () => {
        if (!trackPoints || stations.length === 0) {
            setError(t('error_analysis_preconditions'));
            return;
        }

        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);

        try {
            // Use a timeout to ensure the loading screen renders before the blocking analysis starts
            await new Promise(resolve => setTimeout(resolve, 50));
            const { summary, segments } = analyzeRoute(trackPoints, stations, settings);
            const courseSummary = generateStrategicSummary(summary, segments, language);
            setAnalysisResult({ summary, segments, courseSummary });
        } catch (e: any) {
            setError(e.message || t('error_analysis_unexpected'));
        } finally {
            setIsLoading(false);
        }
    }, [trackPoints, stations, settings, language, t]);

    const handleDownloadSegmentCsv = useCallback(() => {
        if (!analysisResult || !gpxFile) return;

        const headers = [t('segment'), t('distance'), t('elev_gain'), t('elev_loss'), t('avg_grade'), t('start_elev'), t('end_elev')];
        const rows = analysisResult.segments.map(s => [
            `"${s.name.replace(/"/g, '""')}"`,
            s.segmentDist.toFixed(2),
            `+${s.gain.toFixed(1)}`,
            `-${s.loss.toFixed(1)}`,
            s.avgGrade.toFixed(1),
            s.startEle.toFixed(0),
            s.endEle.toFixed(0)
        ].join(','));
    
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        const safeFileName = gpxFile.name.replace('.gpx', '').replace(/[^a-z0-9]/gi, '_').toLowerCase();
        link.setAttribute("download", `trail_segments_${safeFileName}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [analysisResult, gpxFile, t]);
    
    const downloadFile = (content: string, fileName: string, mimeType: string) => {
        const blob = new Blob([content], { type: mimeType });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadTemplate = useCallback(() => {
        const template = "Name,Distance\nAid Station 1,10.5\nCheckpoint A,22.3\nSummit,35.0\n";
        downloadFile(template, "aid_stations_template.csv", "text/csv;charset=utf-8");
    }, []);

    const handleSaveStations = useCallback(() => {
        if (stations.length === 0) return;
        const headers = "Name,Distance\n";
        const rows = stations.map(s => `${s.name},${s.dist}`).join('\n');
        downloadFile(headers + rows, "my_aid_stations.csv", "text/csv;charset=utf-8");
    }, [stations]);

    const handleClearStations = useCallback(() => {
        setAidStationText('');
        setAidStationFile(null);
        setStations([]);
        setStationWarnings([]);
    }, []);

    const isAnalysisDisabled = !trackPoints || stations.length === 0 || isLoading;

    return (
        <div className="flex flex-col md:flex-row h-screen font-sans bg-gray-900 text-gray-200">
            <Sidebar
                language={language}
                onLanguageChange={setLanguage}
                t={t}
                gpxFile={gpxFile}
                onGpxFileChange={handleGpxFileChange}
                aidStationInputMethod={aidStationInputMethod}
                onAidStationInputMethodChange={setAidStationInputMethod}
                aidStationText={aidStationText}
                onAidStationTextChange={setAidStationText}
                aidStationFile={aidStationFile}
                onAidStationFileChange={handleAidStationFileChange}
                stations={stations}
                onClearStations={handleClearStations}
                onSaveStations={handleSaveStations}
                onDownloadTemplate={handleDownloadTemplate}
                settings={settings}
                onSettingsChange={setSettings}
                onAnalyze={handleAnalyze}
                warnings={stationWarnings}
                isAnalysisDisabled={isAnalysisDisabled}
            />
            <main className="flex-1 p-4 md:p-8 overflow-y-auto">
                {isLoading && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <RunIcon />
                        <h2 className="text-2xl font-bold mt-4 text-cyan-400 animate-pulse">{t('processing')}</h2>
                        <p className="mt-2 text-gray-400">{t('processing_subtext')}</p>
                    </div>
                )}
                {error && (
                     <div className="flex flex-col items-center justify-center h-full text-center">
                        <AlertIcon />
                        <h2 className="text-2xl font-bold mt-4 text-red-400">{t('error_title')}</h2>
                        <p className="mt-2 text-gray-300 bg-gray-800 p-4 rounded-md">{error}</p>
                    </div>
                )}
                {!isLoading && !error && !analysisResult && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <RunIcon />
                        <h1 className="text-3xl font-bold mt-4 text-gray-100">{t('app_title')}</h1>
                        <p className="mt-2 text-lg text-gray-400">{t('app_caption_main')}</p>
                    </div>
                )}
                {analysisResult && (
                    <div className="space-y-8">
                        <SummaryStats data={analysisResult.summary} t={t}/>
                        
                        <details className="group" open>
                            <summary className="text-2xl font-bold text-gray-100 mb-4 cursor-pointer list-none flex items-center">
                                {t('strategic_insights')}
                                <span className="ml-auto text-gray-400 group-open:rotate-90 transform transition-transform duration-200">&#x276F;</span>
                            </summary>
                            <div
                                className="prose prose-invert bg-gray-800 p-4 rounded-lg border border-gray-700 max-w-none"
                                dangerouslySetInnerHTML={{ __html: marked(analysisResult.courseSummary) }}
                            />
                        </details>

                        <div>
                            <h2 className="text-2xl font-bold text-gray-100 mb-4">{t('elevation_profile')}</h2>
                            <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                               {trackPoints && <ElevationChart trackPoints={trackPoints} aidStations={stations} t={t}/>}
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-2xl font-bold text-gray-100">{t('segment_data')}</h2>
                                <button
                                    onClick={handleDownloadSegmentCsv}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-sm text-gray-200 font-semibold rounded-lg hover:bg-gray-600 transition-colors"
                                >
                                    <DownloadIcon />
                                    {t('download_csv')}
                                </button>
                            </div>
                            <SegmentTable segments={analysisResult.segments} t={t}/>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;
