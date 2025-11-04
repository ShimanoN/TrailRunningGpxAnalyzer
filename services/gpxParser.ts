import { TrackPoint, AidStation } from '../types';

/**
 * Calculates the geodesic distance between two points using the Haversine formula.
 * @param lat1 Latitude of the first point.
 * @param lon1 Longitude of the first point.
 * @param lat2 Latitude of the second point.
 * @param lon2 Longitude of the second point.
 * @returns The distance in kilometers.
 */
const geodesicDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Parses a GPX file string into an array of track points.
 * @param gpxString The content of the GPX file as a string.
 * @returns A promise that resolves to an array of TrackPoint objects.
 * @throws An error if the GPX file is invalid or contains insufficient track points.
 */
export const parseGpx = (gpxString: string): Promise<TrackPoint[]> => {
  return new Promise((resolve, reject) => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(gpxString, "text/xml");

    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        return reject(new Error("Invalid GPX file format."));
    }

    const trackpoints: TrackPoint[] = [];
    let cumulativeDistance = 0;
    
    const trkpts = xmlDoc.querySelectorAll("trkpt");

    if (trkpts.length === 0) {
        return reject(new Error("No track points found in GPX file."));
    }
    if (trkpts.length < 10) {
        return reject(new Error(`GPX file has insufficient trackpoints (found ${trkpts.length}, minimum: 10).`));
    }

    trkpts.forEach((pt, index) => {
        const lat = parseFloat(pt.getAttribute("lat") || "0");
        const lon = parseFloat(pt.getAttribute("lon") || "0");
        const eleElement = pt.querySelector("ele");
        const ele = eleElement ? parseFloat(eleElement.textContent || "0") : 0;
        const timeElement = pt.querySelector("time");
        const time = timeElement ? new Date(timeElement.textContent || "") : undefined;

        if (index > 0) {
            const prevPoint = trackpoints[trackpoints.length - 1];
            const dist = geodesicDistance(prevPoint.lat, prevPoint.lon, lat, lon);
            cumulativeDistance += dist;
        }

        trackpoints.push({ lat, lon, ele, dist: cumulativeDistance, time });
    });

    // Handle missing elevation data by interpolation
    const elevationMissing = trackpoints.some(p => p.ele === 0 || isNaN(p.ele));
    if (elevationMissing) {
        // Simple linear interpolation
        for (let i = 0; i < trackpoints.length; i++) {
            if (trackpoints[i].ele === 0 || isNaN(trackpoints[i].ele)) {
                let prevIndex = i - 1;
                while(prevIndex >= 0 && (trackpoints[prevIndex].ele === 0 || isNaN(trackpoints[prevIndex].ele))) {
                    prevIndex--;
                }
                const prevEle = prevIndex >= 0 ? trackpoints[prevIndex].ele : 0;
                
                let nextIndex = i + 1;
                while(nextIndex < trackpoints.length && (trackpoints[nextIndex].ele === 0 || isNaN(trackpoints[nextIndex].ele))) {
                    nextIndex++;
                }
                const nextEle = nextIndex < trackpoints.length ? trackpoints[nextIndex].ele : prevEle;
                
                if (prevIndex >= 0 && nextIndex < trackpoints.length) {
                    const ratio = (i - prevIndex) / (nextIndex - prevIndex);
                    trackpoints[i].ele = prevEle + ratio * (nextEle - prevEle);
                } else {
                    trackpoints[i].ele = prevEle; // Use previous if at end
                }
            }
        }
    }


    resolve(trackpoints);
  });
};

/**
 * Parses a CSV-like string from either a file or a textarea into an array of aid stations.
 * @param dataString The content string to parse.
 * @returns A tuple containing an array of AidStation objects and an array of warning strings.
 */
export const parseAidStationCsv = (dataString: string): [AidStation[], string[]] => {
    const stations: AidStation[] = [];
    const warnings: string[] = [];
    
    if (!dataString.trim()) {
        return [[], []];
    }

    let lines = dataString.split('\n');

    // Check for and remove UTF-8 BOM if present
    if (lines.length > 0 && lines[0].charCodeAt(0) === 0xFEFF) {
        lines[0] = lines[0].substring(1);
    }
    
    // Check if the first line is a header and skip it
    if (lines.length > 0) {
        const firstLineParts = lines[0].split(',').map(p => p.trim());
        const looksLikeHeader = firstLineParts.length === 2 && isNaN(parseFloat(firstLineParts[1]));
        if (looksLikeHeader) {
            lines = lines.slice(1);
        }
    }

    lines.forEach((line, index) => {
        const lineNum = index + 1;
        line = line.trim();
        if (!line) return; // Skip empty lines

        const parts = line.split(',').map(p => p.trim());
        if (parts.length !== 2) {
            warnings.push(`Row ${lineNum}: Invalid format. Expected 'Name,Distance(km)'.`);
            return;
        }

        const [name, distStr] = parts;
        const dist = parseFloat(distStr);

        if (!name) {
            warnings.push(`Row ${lineNum}: Name cannot be empty.`);
            return;
        }
        if (isNaN(dist)) {
            warnings.push(`Row ${lineNum}: Invalid distance value '${distStr}'.`);
            return;
        }
        if (dist <= 0) {
            warnings.push(`Row ${lineNum}: Distance must be a positive number (got ${dist}).`);
            return;
        }

        stations.push({ name, dist });
    });

    // Sort by distance to process in order
    stations.sort((a, b) => a.dist - b.dist);
    
    // Remove duplicate stations based on distance, keeping the first one
    const uniqueStations: AidStation[] = [];
    const seenDistances = new Set<number>();
    for (const station of stations) {
        if (!seenDistances.has(station.dist)) {
            uniqueStations.push(station);
            seenDistances.add(station.dist);
        } else {
            warnings.push(`Ignoring duplicate station at distance ${station.dist}km ("${station.name}").`)
        }
    }

    return [uniqueStations, warnings];
};
