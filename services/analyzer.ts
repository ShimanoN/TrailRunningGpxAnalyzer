
import { TrackPoint, AidStation, SegmentData, SummaryData, AidStationOnTrack, Language } from '../types';

/**
 * Applies a moving average to smooth an array of numbers.
 * @param data The array of numbers to smooth.
 * @param windowSize The size of the moving average window.
 * @returns A new array with the smoothed data.
 */
const smoothData = (data: number[], windowSize: number): number[] => {
    if (windowSize <= 1) return data;
    const smoothed = [];
    for (let i = 0; i < data.length; i++) {
        const start = Math.max(0, i - Math.floor(windowSize / 2));
        const end = Math.min(data.length, i + Math.ceil(windowSize / 2));
        const windowSlice = data.slice(start, end);
        const avg = windowSlice.reduce((sum, val) => sum + val, 0) / windowSlice.length;
        smoothed.push(avg);
    }
    return smoothed;
};

/**
 * Calculates cumulative elevation gain and loss from an array of elevations.
 * @param elevations Array of elevation values in meters.
 * @param threshold Minimum elevation change to be considered.
 * @returns An object containing totalGain and totalLoss in meters.
 */
const calculateElevationChanges = (elevations: number[], threshold: number): { gain: number, loss: number } => {
    let gain = 0;
    let loss = 0;
    for (let i = 1; i < elevations.length; i++) {
        const diff = elevations[i] - elevations[i-1];
        if (Math.abs(diff) >= threshold) {
            if (diff > 0) {
                gain += diff;
            } else {
                loss += Math.abs(diff);
            }
        }
    }
    return { gain, loss };
};

/**
 * Finds the index of the trackpoint closest to a target distance.
 * @param trackPoints Array of all track points.
 * @param targetDist The target distance in km.
 * @returns The index of the nearest trackpoint.
 */
const findNearestTrackpoint = (trackPoints: TrackPoint[], targetDist: number): number => {
    let closestIndex = 0;
    let minDiff = Infinity;
    for (let i = 0; i < trackPoints.length; i++) {
        const diff = Math.abs(trackPoints[i].dist - targetDist);
        if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
        }
    }
    return closestIndex;
};


export const analyzeRoute = (
    trackPoints: TrackPoint[],
    aidStations: AidStation[],
    settings: { smoothingWindow: number, elevationThreshold: number }
): { summary: SummaryData, segments: SegmentData[] } => {
    
    const originalElevations = trackPoints.map(p => p.ele);
    const smoothedElevations = smoothData(originalElevations, settings.smoothingWindow);

    const fullRouteChanges = calculateElevationChanges(smoothedElevations, settings.elevationThreshold);
    const summary: SummaryData = {
        totalDist: trackPoints[trackPoints.length - 1].dist,
        totalGain: fullRouteChanges.gain,
        totalLoss: fullRouteChanges.loss,
    };

    const stationsOnTrack: AidStationOnTrack[] = aidStations.map(station => {
        const trackPointIndex = findNearestTrackpoint(trackPoints, station.dist);
        return {
            ...station,
            trackPointIndex,
            actualDist: trackPoints[trackPointIndex].dist,
            ele: smoothedElevations[trackPointIndex],
        };
    });

    const allStops: AidStationOnTrack[] = [
        { name: 'Start', dist: 0, trackPointIndex: 0, actualDist: 0, ele: smoothedElevations[0] },
        ...stationsOnTrack,
        { 
            name: 'Finish', 
            dist: summary.totalDist, 
            trackPointIndex: trackPoints.length - 1, 
            actualDist: summary.totalDist,
            ele: smoothedElevations[trackPoints.length - 1] 
        }
    ];

    const segments: SegmentData[] = [];
    for (let i = 0; i < allStops.length - 1; i++) {
        const start = allStops[i];
        const end = allStops[i+1];
        
        if (start.trackPointIndex >= end.trackPointIndex) continue;

        const segmentElevations = smoothedElevations.slice(start.trackPointIndex, end.trackPointIndex + 1);
        const segmentChanges = calculateElevationChanges(segmentElevations, settings.elevationThreshold);

        const segmentDist = end.actualDist - start.actualDist;
        const elevationChange = end.ele - start.ele;
        const avgGrade = segmentDist > 0 ? (elevationChange / (segmentDist * 1000)) * 100 : 0;
        
        segments.push({
            id: i,
            name: `${start.name} → ${end.name}`,
            startDist: start.actualDist,
            endDist: end.actualDist,
            segmentDist,
            gain: segmentChanges.gain,
            loss: segmentChanges.loss,
            avgGrade: avgGrade,
            startEle: start.ele,
            endEle: end.ele,
        });
    }

    return { summary, segments };
};

// --- Strategic Summary Generation ---

const t = (lang: Language, key: string, replacements?: Record<string, string | number>) => {
    const translations: Record<string, Record<string, string>> = {
        en: {
            // ... (English translations as per request)
            course_profile: "🏔️ Course Profile", category: "Category", profile: "Profile", vertical_intensity: "Vertical Intensity",
            short_trail: "Short Trail", medium_trail: "Medium Distance Trail", long_trail: "Long Trail / Ultra (50M-100K)", ultra_distance: "Ultra Distance (100K+)",
            rolling: "Rolling", hilly: "Hilly", mountainous: "Mountainous", extreme_vertical: "Extreme Vertical",
            critical_segments: "📍 Critical Segments", hardest_climb: "Hardest Climb", steepest_descent: "Steepest Descent", longest_section: "Longest Section",
            strategy: "Strategy", phase_breakdown: "🎯 Phase-by-Phase Breakdown", early_phase: "Early Phase", middle_phase: "Middle Phase", final_phase: "Final Phase",
            key_focus: "Key Focus", recommendations: "💡 Strategic Recommendations", time_estimates: "⏱️ Estimated Time Ranges", runner_level: "Level",
            finish_time: "Estimated Finish Time", avg_pace: "Avg Pace (min/km)",
            elite: "Elite", advanced: "Advanced", intermediate: "Intermediate", beginner: "Beginner",
        },
        ja: {
            // ... (Japanese translations as per request)
            course_profile: "🏔️ コースプロファイル", category: "カテゴリ", profile: "特性", vertical_intensity: "獲得標高強度",
            short_trail: "ショートトレイル", medium_trail: "ミドルディスタンストレイル", long_trail: "ロングトレイル / ウルトラ (50M-100K)", ultra_distance: "ウルトラディスタンス (100K+)",
            rolling: "起伏あり", hilly: "丘陵地", mountainous: "山岳", extreme_vertical: "超高難度の累積標高",
            critical_segments: "📍 重要区間", hardest_climb: "最難関の登り", steepest_descent: "最急勾配の下り", longest_section: "最長区間",
            strategy: "戦略", phase_breakdown: "🎯 フェーズ別詳細", early_phase: "序盤", middle_phase: "中盤", final_phase: "終盤",
            key_focus: "重点ポイント", recommendations: "💡 戦略的推奨事項", time_estimates: "⏱️ 推定完走タイム", runner_level: "レベル",
            finish_time: "推定完走時間", avg_pace: "平均ペース (分/km)",
            elite: "エリート", advanced: "上級", intermediate: "中級", beginner: "初級",
        }
    };
    let text = translations[lang][key] || key;
    if (replacements) {
        Object.keys(replacements).forEach(rKey => {
            text = text.replace(`{${rKey}}`, String(replacements[rKey]));
        });
    }
    return text;
};

export const generateStrategicSummary = (
    summary: SummaryData,
    segments: SegmentData[],
    lang: Language
): string => {
    if (segments.length === 0) return "";

    // 1. Course Classification
    let categoryKey: string;
    if (summary.totalDist < 30) categoryKey = "short_trail";
    else if (summary.totalDist < 60) categoryKey = "medium_trail";
    else if (summary.totalDist < 100) categoryKey = "long_trail";
    else categoryKey = "ultra_distance";
    const category = t(lang, categoryKey);

    const verticalIntensity = (summary.totalGain) / summary.totalDist; // Only gain per km
    let profileKey: string;
    if (verticalIntensity < 30) profileKey = "rolling";
    else if (verticalIntensity < 50) profileKey = "hilly";
    else if (verticalIntensity < 75) profileKey = "mountainous";
    else profileKey = "extreme_vertical";
    const profile = t(lang, profileKey);

    // 2. Key Segments Identification
    const steepestClimb = [...segments].sort((a, b) => b.avgGrade - a.avgGrade)[0];
    const steepestDescent = [...segments].sort((a, b) => a.avgGrade - b.avgGrade)[0];
    const longestSegment = [...segments].sort((a, b) => b.segmentDist - a.segmentDist)[0];

    // 3. Phase Analysis
    const numSegments = segments.length;
    const third = Math.ceil(numSegments / 3);
    const earlyPhase = segments.slice(0, third);
    const midPhase = segments.slice(third, 2 * third);
    const latePhase = segments.slice(2 * third);

    const analyzePhase = (phaseSegments: SegmentData[]) => ({
        dist: phaseSegments.reduce((sum, s) => sum + s.segmentDist, 0),
        gain: phaseSegments.reduce((sum, s) => sum + s.gain, 0),
    });

    const phases = {
        early: analyzePhase(earlyPhase),
        mid: analyzePhase(midPhase),
        late: analyzePhase(latePhase),
    };

    // 4. Tactical Recommendations
    const recommendations: string[] = [];
    if (lang === 'ja') {
        if (phases.early.gain > summary.totalGain * 0.4) recommendations.push(`**序盤の登りに注意**: コース全体の獲得標高の40%以上が序盤に集中しています。体力を温存し、冷静にペースを刻みましょう。`);
        if (steepestClimb.avgGrade > 15) recommendations.push(`**急登区間**: 「${steepestClimb.name}」は平均勾配${steepestClimb.avgGrade.toFixed(1)}%の急登です。この区間は効率的なパワーハイクに切り替えるのが賢明です。`);
        if (steepestDescent.avgGrade < -15) recommendations.push(`**テクニカルな下り**: 「${steepestDescent.name}」は平均勾配${steepestDescent.avgGrade.toFixed(1)}%の急な下りです。大腿四頭筋への負担を管理し、慎重に下りましょう。`);
        if (phases.late.gain > summary.totalGain * 0.4) recommendations.push(`**終盤が鍵**: 獲得標高の40%以上が終盤に待ち構えています。序盤から中盤にかけてのエネルギー管理が完走の鍵となります。`);
        const avgDistBetweenAids = summary.totalDist / (segments.length);
        if (avgDistBetweenAids > 10) recommendations.push(`**補給計画**: エイド間が平均${avgDistBetweenAids.toFixed(1)}kmと長めです。予備の水分と補給食を携帯しましょう。`);
    } else {
        if (phases.early.gain > summary.totalGain * 0.4) recommendations.push(`**Conservative Start**: Over 40% of the total elevation gain is in the first third. Manage your effort wisely to save energy.`);
        if (steepestClimb.avgGrade > 15) recommendations.push(`**Power-Hike Section**: The segment '${steepestClimb.name}' is a major climb with a ${steepestClimb.avgGrade.toFixed(1)}% average grade. Plan to hike this efficiently.`);
        if (steepestDescent.avgGrade < -15) recommendations.push(`**Technical Descent**: Be prepared for '${steepestDescent.name}', which has a steep ${steepestDescent.avgGrade.toFixed(1)}% average grade. Control your pace to protect your quads.`);
        if (phases.late.gain > summary.totalGain * 0.4) recommendations.push(`**Back-Loaded Course**: A significant portion of the climbing comes in the final third. Aggressive energy conservation early on is critical.`);
        const avgDistBetweenAids = summary.totalDist / (segments.length);
        if (avgDistBetweenAids > 10) recommendations.push(`**Carry Supplies**: The average distance between aid is ${avgDistBetweenAids.toFixed(1)}km. Consider carrying extra hydration and nutrition.`);
    }

    // 5. Time Estimation
    const basePaces = { beginner: 10, intermediate: 8, advanced: 6.5, elite: 5 }; // min/km on flat
    const estimates = Object.entries(basePaces).map(([level, pace]) => {
        const flatTime = summary.totalDist * pace;
        const climbTime = summary.totalGain / 10; // Simple model: 1 min per 10m gain
        const totalMinutes = flatTime + climbTime;
        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.floor(totalMinutes % 60);
        const seconds = Math.floor((totalMinutes * 60) % 60);
        const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        const avgPaceMinutes = Math.floor(totalMinutes / summary.totalDist);
        const avgPaceSeconds = Math.floor(((totalMinutes / summary.totalDist) * 60) % 60);
        const formattedPace = `${avgPaceMinutes}'${String(avgPaceSeconds).padStart(2, '0')}"`;
        return { level: t(lang, level), time: formattedTime, pace: formattedPace };
    });

    // 6. Build Markdown Output
    let markdown = `
### ${t(lang, 'course_profile')}
- **${t(lang, 'category')}**: ${category}
- **${t(lang, 'profile')}**: ${profile}
- **${t(lang, 'vertical_intensity')}**: ${verticalIntensity.toFixed(1)} m/km

### ${t(lang, 'critical_segments')}
- **${t(lang, 'hardest_climb')}**: ${steepestClimb.name} (${steepestClimb.avgGrade.toFixed(1)}%)
- **${t(lang, 'steepest_descent')}**: ${steepestDescent.name} (${steepestDescent.avgGrade.toFixed(1)}%)
- **${t(lang, 'longest_section')}**: ${longestSegment.name} (${longestSegment.segmentDist.toFixed(1)} km)

### ${t(lang, 'phase_breakdown')}
- **${t(lang, 'early_phase')} (0-${phases.early.dist.toFixed(1)}km)**: +${phases.early.gain.toFixed(0)}m
- **${t(lang, 'middle_phase')} (${phases.early.dist.toFixed(1)}-${(phases.early.dist + phases.mid.dist).toFixed(1)}km)**: +${phases.mid.gain.toFixed(0)}m
- **${t(lang, 'final_phase')} (${(phases.early.dist + phases.mid.dist).toFixed(1)}-${summary.totalDist.toFixed(1)}km)**: +${phases.late.gain.toFixed(0)}m

### ${t(lang, 'recommendations')}
${recommendations.map(r => `- ${r}`).join('\n')}

### ${t(lang, 'time_estimates')}
| ${t(lang, 'runner_level')} | ${t(lang, 'finish_time')} | ${t(lang, 'avg_pace')} |
|:---|:---:|:---:|
${estimates.map(e => `| ${e.level} | ${e.time} | ${e.pace} |`).join('\n')}
`;
    return markdown.trim();
};
