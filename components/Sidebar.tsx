
import React from 'react';
import { Settings } from '../types';
import { UploadIcon, SettingsIcon, AnalyzeIcon } from './Icons';

interface SidebarProps {
    onFileChange: (file: File | null) => void;
    aidStationText: string;
    onAidStationTextChange: (text: string) => void;
    settings: Settings;
    onSettingsChange: (settings: Settings) => void;
    onAnalyze: () => void;
    warnings: string[];
    isAnalysisDisabled: boolean;
    fileName: string | null;
}

const Sidebar: React.FC<SidebarProps> = ({
    onFileChange,
    aidStationText,
    onAidStationTextChange,
    settings,
    onSettingsChange,
    onAnalyze,
    warnings,
    isAnalysisDisabled,
    fileName,
}) => {

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        onFileChange(file || null);
    };

    return (
        <aside className="w-full md:w-96 bg-gray-800 p-6 flex flex-col space-y-6 border-r border-gray-700">
            <div className="flex-grow space-y-6">
                <div>
                    <h2 className="text-xl font-bold mb-3 text-gray-100">📂 Data Input</h2>
                    <label htmlFor="file-upload" className="w-full cursor-pointer bg-gray-700 border-2 border-dashed border-gray-600 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:border-cyan-500 hover:bg-gray-600 transition-colors">
                        <UploadIcon />
                        <span className="mt-2 text-sm font-semibold text-gray-200">{fileName || "Upload GPX File"}</span>
                        <p className="mt-1 text-xs text-gray-400">Max 10MB, GPX format</p>
                    </label>
                    <input id="file-upload" type="file" accept=".gpx" className="hidden" onChange={handleFileUpload} />
                </div>
                
                <div>
                    <h3 className="text-lg font-semibold mb-2 text-gray-100">🎯 Aid Stations</h3>
                    <textarea
                        value={aidStationText}
                        onChange={(e) => onAidStationTextChange(e.target.value)}
                        placeholder={"Aid Station 1, 10.5\nCheckpoint A, 22.3\nSummit, 35.0"}
                        className="w-full h-40 p-3 bg-gray-900 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors text-gray-200"
                        aria-label="Enter Aid Station Information"
                    />
                    <p className="text-xs text-gray-400 mt-1">Format: Name, Distance(km) - one per line</p>
                    {warnings.length > 0 && (
                        <div className="mt-2 p-2 bg-yellow-900/50 border border-yellow-700 rounded-md text-yellow-200 text-xs space-y-1">
                            <p className="font-bold">Input Warnings:</p>
                            {warnings.map((w, i) => <p key={i}>- {w}</p>)}
                        </div>
                    )}
                </div>

                <details className="group">
                    <summary className="text-lg font-semibold text-gray-100 cursor-pointer list-none flex items-center">
                        <SettingsIcon />
                        <span className="ml-2">Advanced Settings</span>
                        <span className="ml-auto text-gray-400 group-open:rotate-90 transform transition-transform duration-200">&#x276F;</span>
                    </summary>
                    <div className="mt-4 space-y-4 pl-6 border-l-2 border-gray-700">
                        <div>
                            <label htmlFor="elevation-threshold" className="block text-sm font-medium text-gray-300">
                                Elevation Change Threshold ({settings.elevationThreshold.toFixed(1)}m)
                            </label>
                            <input
                                id="elevation-threshold"
                                type="range"
                                min="0"
                                max="5"
                                step="0.1"
                                value={settings.elevationThreshold}
                                onChange={(e) => onSettingsChange({ ...settings, elevationThreshold: parseFloat(e.target.value) })}
                                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                            />
                            <p className="text-xs text-gray-400 mt-1">Ignore small elevation changes to reduce noise.</p>
                        </div>
                        <div>
                            <label htmlFor="smoothing-window" className="block text-sm font-medium text-gray-300">
                                Elevation Smoothing Window ({settings.smoothingWindow})
                            </label>
                             <input
                                id="smoothing-window"
                                type="range"
                                min="1"
                                max="20"
                                step="1"
                                value={settings.smoothingWindow}
                                onChange={(e) => onSettingsChange({ ...settings, smoothingWindow: parseInt(e.target.value) })}
                                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                            />
                            <p className="text-xs text-gray-400 mt-1">Moving average window size (1 = no smoothing).</p>
                        </div>
                    </div>
                </details>
            </div>
            
            <div className="flex-shrink-0">
                <button
                    onClick={onAnalyze}
                    disabled={isAnalysisDisabled}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                >
                    <AnalyzeIcon />
                    Analyze Route
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
