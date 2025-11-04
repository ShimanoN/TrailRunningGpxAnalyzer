
export type Language = 'en' | 'ja';

export interface TrackPoint {
  lat: number;
  lon: number;
  ele: number;
  dist: number; // Cumulative distance in km
  time?: Date;
}

export interface AidStation {
  name: string;
  dist: number; // Target distance in km
}

export interface AidStationOnTrack extends AidStation {
  trackPointIndex: number;
  actualDist: number;
  ele: number;
}

export interface SegmentData {
  id: number;
  name: string;
  startDist: number;
  endDist: number;
  segmentDist: number;
  gain: number;
  loss: number;
  avgGrade: number;
  startEle: number;
  endEle: number;
}

export interface SummaryData {
  totalDist: number;
  totalGain: number;
  totalLoss: number;
}

export interface AnalysisResult {
  summary: SummaryData;
  segments: SegmentData[];
  courseSummary: string;
}

export interface Settings {
    elevationThreshold: number;
    smoothingWindow: number;
}