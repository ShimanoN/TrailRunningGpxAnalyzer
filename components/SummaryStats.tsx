
import React from 'react';
import { SummaryData } from '../types';

interface SummaryStatsProps {
    data: SummaryData;
}

const StatCard: React.FC<{ label: string; value: string; }> = ({ label, value }) => (
    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 shadow-lg">
        <p className="text-sm text-gray-400">{label}</p>
        <p className="text-3xl font-bold text-white">{value}</p>
    </div>
);


const SummaryStats: React.FC<SummaryStatsProps> = ({ data }) => {
    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-100 mb-4">Route Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <StatCard label="Total Distance" value={`${data.totalDist.toFixed(2)} km`} />
                <StatCard label="Total Elevation Gain" value={`${data.totalGain.toFixed(0)} m`} />
                <StatCard label="Total Elevation Loss" value={`${data.totalLoss.toFixed(0)} m`} />
            </div>
        </div>
    );
};

export default SummaryStats;
