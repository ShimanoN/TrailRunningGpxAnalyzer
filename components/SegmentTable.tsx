
import React from 'react';
import { SegmentData } from '../types';

interface SegmentTableProps {
    segments: SegmentData[];
    t: (key: string) => string;
}

const SegmentTable: React.FC<SegmentTableProps> = ({ segments, t }) => {
    const headers = [
        t('segment'),
        t('distance'),
        t('elev_gain'),
        t('elev_loss'),
        t('avg_grade'),
        t('start_elev'),
        t('end_elev')
    ];

    const getGradeColor = (grade: number) => {
        if (grade > 6) return 'text-red-400';
        if (grade > 3) return 'text-yellow-400';
        if (grade < -6) return 'text-sky-400';
        if (grade < -3) return 'text-green-400';
        return 'text-gray-300';
    };

    return (
        <div className="overflow-x-auto bg-gray-800 rounded-lg border border-gray-700">
            <table className="min-w-full divide-y divide-gray-700">
                <thead className="bg-gray-700/50">
                    <tr>
                        {headers.map((header) => (
                            <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="bg-gray-800 divide-y divide-gray-700">
                    {segments.map((segment) => (
                        <tr key={segment.id} className="hover:bg-gray-700/50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">{segment.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{segment.segmentDist.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-400">+{segment.gain.toFixed(1)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-red-400">-{segment.loss.toFixed(1)}</td>
                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${getGradeColor(segment.avgGrade)}`}>
                                {segment.avgGrade.toFixed(1)}%
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{segment.startEle.toFixed(0)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{segment.endEle.toFixed(0)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default SegmentTable;
