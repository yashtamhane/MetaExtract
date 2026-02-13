import type { GPSData } from '../types/metadata';

interface RiskInput {
  gps: GPSData | null;
  serialNumber: string | null;
  lensModel: string | null;
  dateTime: string | null;
}

export function calculateRiskScore(input: RiskInput): { score: number; level: 'low' | 'medium' | 'high' } {
  let score = 0;

  if (input.gps) score += 50;
  if (input.serialNumber || input.lensModel) score += 20;
  if (input.dateTime) score += 10;

  // Clamp
  score = Math.min(score, 100);

  let level: 'low' | 'medium' | 'high' = 'low';
  if (score >= 50) level = 'high';
  else if (score >= 20) level = 'medium';

  return { score, level };
}
