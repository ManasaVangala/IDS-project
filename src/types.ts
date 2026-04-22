export type UserRole = 'Admin' | 'Security Analyst' | 'Viewer';

export interface User {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  role: UserRole;
  createdAt: number;
}

export type ThreatSeverity = 'Low' | 'Medium' | 'High';
export type AttackType = 'DoS' | 'Probe' | 'R2L' | 'U2R';
export type TrafficType = 'Normal' | 'Attack';

export interface TrafficRecord {
  id: string;
  timestamp: number;
  sourceIp: string;
  destIp: string;
  protocol: string;
  bytes: number;
  type: TrafficType;
  confidenceScore?: number; // 0-100
  attackType?: AttackType;
  severity?: ThreatSeverity;
  isFlagged: boolean;
  explanation?: string;
}

export interface Alert {
  id: string;
  trafficId: string;
  timestamp: number;
  attackType: AttackType;
  severity: ThreatSeverity;
  sourceIp: string;
  resolved: boolean;
  actionTaken?: 'Blocked IP' | 'Marked Suspicious';
}
