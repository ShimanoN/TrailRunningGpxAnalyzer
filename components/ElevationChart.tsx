
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, ReferenceLine } from 'recharts';
import { TrackPoint, AidStation } from '../types';

interface ElevationChartProps {
    trackPoints: TrackPoint[];
    aidStations: AidStation[];
    t: (key: string) => string;
}

const ElevationChart: React.FC<ElevationChartProps> = ({ trackPoints, aidStations, t }) => {
    const MAX_PLOT_POINTS = 5000;
    const step = trackPoints.length > MAX_PLOT_POINTS ? Math.floor(trackPoints.length / MAX_PLOT_POINTS) : 1;
    const plotData = trackPoints.filter((_, index) => index % step === 0);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-gray-900/80 p-3 rounded-md border border-gray-600">
                    <p className="text-sm font-bold text-cyan-400">{`${t('distance_label')}: ${label.toFixed(2)} km`}</p>
                    <p className="text-sm text-gray-200">{`${t('elevation_label')}: ${payload[0].value.toFixed(0)} m`}</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div style={{ width: '100%', height: 400 }}>
            <ResponsiveContainer>
                <AreaChart
                    data={plotData}
                    margin={{ top: 5, right: 20, left: 10, bottom: 20 }}
                >
                    <defs>
                        <linearGradient id="colorElevation" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#4a5568" />
                    <XAxis
                        dataKey="dist"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        tickFormatter={(tick) => `${tick.toFixed(0)}`}
                        stroke="#a0aec0"
                        label={{ value: t('distance_km'), position: "insideBottom", offset: -15, fill: "#a0aec0" }}
                    />
                    <YAxis
                        stroke="#a0aec0"
                        domain={['dataMin - 20', 'dataMax + 20']}
                        tickFormatter={(tick) => `${tick.toFixed(0)}`}
                        label={{ value: t('elevation_m'), angle: -90, position: 'insideLeft', fill: "#a0aec0", dx: -10 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="ele" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorElevation)" />
                    {aidStations.map(aid => (
                        <ReferenceLine
                            key={aid.name}
                            x={aid.dist}
                            stroke="#f87171"
                            strokeDasharray="4 4"
                            strokeWidth={2}
                            label={{ value: aid.name, position: "top", fill: '#f87171', fontSize: 12, fontWeight: 'bold' }}
                        />
                    ))}
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

export default ElevationChart;
