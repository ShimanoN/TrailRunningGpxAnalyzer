
import { GoogleGenAI } from "@google/genai";
import { SummaryData, SegmentData } from '../types';

/**
 * Generates an insightful summary of the trail running course using the Gemini API.
 * @param summary Overall route summary data.
 * @param segments Detailed data for each segment.
 * @returns A promise that resolves to a string containing the course summary.
 */
export const getCourseSummary = async (summary: SummaryData, segments: SegmentData[]): Promise<string> => {
    if (!process.env.API_KEY) {
        return "Gemini API key not configured. Please set the API_KEY environment variable.";
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        const segmentsDescription = segments.map(s => 
            `- Segment: ${s.name}, Distance: ${s.segmentDist.toFixed(2)} km, Gain: ${s.gain.toFixed(0)} m, Loss: ${s.loss.toFixed(0)} m, Avg Grade: ${s.avgGrade.toFixed(1)}%`
        ).join('\n');

        const prompt = `
You are an expert trail running coach providing a race strategy analysis. Based on the following GPX data, provide a concise, encouraging, and insightful summary of the running course. Your analysis should be 2-4 sentences long.

Highlight the most challenging segments (significant climbs or steep descents), mention any relatively flat/fast sections, and give a general feel for the course to help a runner prepare their pacing and mental strategy.

**Course Data:**

Total Distance: ${summary.totalDist.toFixed(2)} km
Total Elevation Gain: ${summary.totalGain.toFixed(0)} m
Total Elevation Loss: ${summary.totalLoss.toFixed(0)} m

**Segment Analysis:**
${segmentsDescription}

**Analysis:**
`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return "Could not generate course summary. The AI service may be unavailable.";
    }
};
