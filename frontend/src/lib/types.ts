export interface User {
  id: string;
  clerk_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface UserProfile extends User {
  rivalry_count: number;
  total_wins: number;
  total_losses: number;
  nemesis_score: number;
  greatest_nemesis?: string;
}

export interface Rivalry {
  id: string;
  name: string;
  created_by: string;
  invite_code: string;
  created_at: string;
  members?: User[];
}

export interface RivalrySummary extends Rivalry {
  member_count: number;
  active_competitions: number;
  leader?: string;
}

export interface Competition {
  id: string;
  rivalry_id: string;
  name: string;
  description: string | null;
  unit: string;
  start_date: string;
  end_date: string | null;
  ongoing: boolean;
  created_by: string;
  created_at: string;
  standings?: Standing[];
}

export interface Standing {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total: number;
  check_ins: number;
  rank: number;
}

export interface CheckIn {
  id: string;
  competition_id: string;
  user_id: string;
  display_name: string;
  value: number;
  note: string | null;
  created_at: string;
}

export interface TrashTalkMessage {
  id: string;
  rivalry_id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  message: string | null;
  giphy_url: string | null;
  created_at: string;
}
