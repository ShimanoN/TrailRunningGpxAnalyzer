
import { TrackPoint, AidStation, SegmentData, SummaryData, AidStationOnTrack } from '../types';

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

/**
 * The main analysis function that processes track points and aid stations.
 * @param trackPoints The array of parsed GPX track points.
 * @param aidStations The array of user-defined aid stations.
 * @param settings Analysis settings including smoothing and threshold.
 * @returns An object containing summary data and segment data.
 */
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
