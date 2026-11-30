export type MatchStatus =
  | 'SCHEDULED'
  | 'IN_PLAY'
  | 'PAUSED'
  | 'LIVE'
  | 'FINISHED'
  | 'POSTPONED'
  | 'CANCELLED';

export interface Competition {
  id: string;
  name: string;
  slug: string;
  country: string;
  countryCode?: string;
  category: string;
  tier: number;
  logoUrl?: string;
  hasStandings: boolean;
  hasTopScorers: boolean;
  hasLineups: boolean;
  hasStats: boolean;
  updatedAt: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string;
  score?: number | null;
}

export interface MatchScore {
  home: number | null;
  away: number | null;
}

export interface Fixture {
  id: string;
  competitionId: string;
  competitionName: string;
  competitionSlug: string;
  country: string;
  round?: string | number;
  utcDate: string;
  status: MatchStatus;
  minute?: number | string | null;
  homeTeam: Team;
  awayTeam: Team;
  score: MatchScore;
  venue?: string;
  referee?: string;
  updatedAt: string;
}

export interface MatchEvent {
  id?: string;
  type: string;
  minute: number | string;
  extraTimeMinute?: number;
  teamId?: string;
  team?: string;
  playerName?: string;
  player?: string;
  assistPlayerName?: string;
  assist?: string | null;
  subOffPlayerName?: string;
  description?: string | null;
}

export interface LineupPlayer {
  id: string;
  name: string;
  number: number | string;
  position: string;
  rating?: number | null;
  captain?: boolean;
}

export interface TeamLineup {
  formation: string;
  coach?: string;
  starters: LineupPlayer[];
  bench: LineupPlayer[];
}

export interface MatchLineups {
  matchId: string;
  updatedAt?: string;
  home?: TeamLineup;
  away?: TeamLineup;
  home_formation?: string;
  away_formation?: string;
}

export interface StatItem {
  title: string;
  homeValue: number | string;
  awayValue: number | string;
  type?: 'percentage' | 'number';
}

export interface MatchStatistics {
  matchId: string;
  updatedAt?: string;
  stats?: StatItem[];
}

export interface MatchEventsData {
  matchId: string;
  updatedAt?: string;
  events: MatchEvent[];
}

export interface StandingRow {
  position: number;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form?: string[];
}

export interface CompetitionStandings {
  competitionId: string;
  competitionName: string;
  season?: string;
  updatedAt: string;
  table: StandingRow[];
}

export interface TopScorer {
  rank: number;
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  goals: number;
  assists?: number;
  penalties?: number;
  matchesPlayed?: number;
}

export interface CompetitionScorers {
  competitionId: string;
  competitionName: string;
  updatedAt: string;
  scorers: TopScorer[];
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  source: string;
  publishedAt: string;
  url: string;
  category?: string;
}

export interface NewsArticle extends NewsItem {
  content: string[];
  author?: string;
}

export interface SyncMeta {
  platform: string;
  version: string;
  provider: string;
  lastSuccessfulSync: string;
  activeMatchesCount: number;
  totalCompetitions: number;
}
