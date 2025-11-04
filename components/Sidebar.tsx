
import React from 'react';
import { Settings, AidStation, Language } from '../types';
import { UploadIcon, SettingsIcon, AnalyzeIcon, CsvIcon, TemplateIcon, SaveIcon, ClearIcon } from './Icons';

interface SidebarProps {
    language: Language;
    onLanguageChange: (lang: Language) => void;
    t: (key: string, replacements?: Record<string, string | number>) => string;
    
    gpxFile: File | null;
    onGpxFileChange: (file: File | null) => void;
    
    aidStationInputMethod: 'manual' | 'csv';
    onAidStationInputMethodChange: (method: 'manual' | 'csv') => void;
    aidStationText: string;
    onAidStationTextChange: (text: string) => void;
    aidStationFile: File | null;
    onAidStationFileChange: (file: File | null) => void;
    stations: AidStation[];
    onClearStations: () => void;
    onSaveStations: () => void;
    onDownloadTemplate: () => void;

    settings: Settings;
    onSettingsChange: (settings: Settings) => void;
    onAnalyze: () => void;
    warnings: string[];
    isAnalysisDisabled: boolean;
}

const Sidebar: React.FC<SidebarProps> = (props) => {
    const {
        language, onLanguageChange, t,
        gpxFile, onGpxFileChange, aidStationInputMethod, onAidStationInputMethodChange,
        aidStationText, onAidStationTextChange, aidStationFile, onAidStationFileChange,
        stations, onClearStations, onSaveStations, onDownloadTemplate,
        settings, onSettingsChange, onAnalyze, warnings, isAnalysisDisabled
    } = props;

    return (
        <aside className="w-full md:w-96 bg-gray-800 p-6 flex flex-col space-y-6 border-r border-gray-700 overflow-y-auto">
            <div className="flex-grow space-y-6">
                
                <div>
                    <h3 className="text-lg font-semibold text-gray-100 mb-2">🌐 {t('language_select')}</h3>
                     <div className="flex bg-gray-900 rounded-lg p-1">
                        <button onClick={() => onLanguageChange('en')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${language === 'en' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>English</button>
                        <button onClick={() => onLanguageChange('ja')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${language === 'ja' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>日本語</button>
                    </div>
                </div>

                <div>
                    <h2 className="text-xl font-bold mb-3 text-gray-100">{t('data_input')}</h2>
                    <label htmlFor="gpx-upload" className="w-full cursor-pointer bg-gray-700 border-2 border-dashed border-gray-600 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:border-cyan-500 hover:bg-gray-600 transition-colors">
                        <UploadIcon />
                        <span className="mt-2 text-sm font-semibold text-gray-200">{gpxFile?.name || t('upload_gpx')}</span>
                        <p className="mt-1 text-xs text-gray-400">{t('upload_help')}</p>
                    </label>
                    <input id="gpx-upload" type="file" accept=".gpx" className="hidden" onChange={(e) => onGpxFileChange(e.target.files?.[0] || null)} />
                </div>
                
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-100">{t('aid_stations')}</h3>
                    
                    <div className="flex bg-gray-900 rounded-lg p-1">
                        <button onClick={() => onAidStationInputMethodChange('manual')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${aidStationInputMethod === 'manual' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>{t('manual_entry')}</button>
                        <button onClick={() => onAidStationInputMethodChange('csv')} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${aidStationInputMethod === 'csv' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>{t('upload_csv')}</button>
                    </div>

                    {aidStationInputMethod === 'manual' ? (
                        <div>
                             <textarea
                                value={aidStationText}
                                onChange={(e) => onAidStationTextChange(e.target.value)}
                                placeholder={"Aid Station 1, 10.5\nCheckpoint A, 22.3"}
                                className="w-full h-40 p-3 bg-gray-900 border border-gray-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors text-gray-200"
                                aria-label={t('aid_station_placeholder')}
                            />
                            <p className="text-xs text-gray-400 mt-1">{t('manual_entry_help')}</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <label htmlFor="aid-csv-upload" className="w-full cursor-pointer bg-gray-700 border-2 border-dashed border-gray-600 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:border-cyan-500 hover:bg-gray-600 transition-colors">
                                <CsvIcon />
                                <span className="mt-2 text-sm font-semibold text-gray-200">{aidStationFile?.name || t('upload_csv_file')}</span>
                                <p className="mt-1 text-xs text-gray-400">{t('csv_format_label')}</p>
                            </label>
                            <input id="aid-csv-upload" type="file" accept=".csv" className="hidden" onChange={(e) => onAidStationFileChange(e.target.files?.[0] || null)} />
                             <details className="text-xs">
                                <summary className="cursor-pointer text-gray-400 hover:text-white">{t('csv_example_show')}</summary>
                                <pre className="mt-2 p-2 bg-gray-900 rounded text-gray-300"><code>{`Name,Distance\nAid Station 1,10.5\nCheckpoint A,22.3`}</code></pre>
                            </details>
                        </div>
                    )}

                    {stations.length > 0 && (
                         <details className="group">
                            <summary className="text-sm font-semibold text-gray-100 cursor-pointer list-none flex items-center">
                               <span>{t('loaded_stations', { count: stations.length })}</span>
                               <span className="ml-auto text-gray-400 group-open:rotate-90 transform transition-transform duration-200">&#x276F;</span>
                           </summary>
                           <div className="mt-2 p-2 bg-gray-900 rounded-md max-h-32 overflow-y-auto border border-gray-700">
                               <ul className="text-xs text-gray-300 space-y-1">
                                   {stations.map(s => <li key={s.dist} className="flex justify-between"><span>{s.name}</span> <span>{s.dist} km</span></li>)}
                               </ul>
                           </div>
                        </details>
                    )}

                    {warnings.length > 0 && (
                        <div className="mt-2 p-2 bg-yellow-900/50 border border-yellow-700 rounded-md text-yellow-200 text-xs space-y-1">
                            <p className="font-bold">{t('warnings')}</p>
                            {warnings.map((w, i) => <p key={i}>- {w}</p>)}
                        </div>
                    )}
                    
                    <div className="grid grid-cols-3 gap-2 text-xs">
                         <button onClick={onDownloadTemplate} className="flex flex-col items-center p-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors"><TemplateIcon/><span>{t('template_btn')}</span></button>
                         <button onClick={onSaveStations} disabled={stations.length === 0} className="flex flex-col items-center p-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><SaveIcon/><span>{t('save_btn')}</span></button>
                         <button onClick={onClearStations} className="flex flex-col items-center p-2 bg-gray-700 rounded hover:bg-gray-600 transition-colors"><ClearIcon/><span>{t('clear_btn')}</span></button>
                    </div>
                </div>

                <details className="group">
                    <summary className="text-lg font-semibold text-gray-100 cursor-pointer list-none flex items-center">
                        <SettingsIcon />
                        <span className="ml-2">{t('advanced_settings')}</span>
                        <span className="ml-auto text-gray-400 group-open:rotate-90 transform transition-transform duration-200">&#x276F;</span>
                    </summary>
                    <div className="mt-4 space-y-4 pl-6 border-l-2 border-gray-700">
                        <div>
                            <label htmlFor="elevation-threshold" className="block text-sm font-medium text-gray-300">
                                {t('elevation_threshold')} ({settings.elevationThreshold.toFixed(1)}m)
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
                            <p className="text-xs text-gray-400 mt-1">{t('threshold_help')}</p>
                        </div>
                        <div>
                            <label htmlFor="smoothing-window" className="block text-sm font-medium text-gray-300">
                                {t('smoothing_window')} ({settings.smoothingWindow})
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
                            <p className="text-xs text-gray-400 mt-1">{t('smoothing_help')}</p>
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
                    {t('analyze_btn')}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
