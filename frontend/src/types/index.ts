export interface User {
  id: string;
  username: string;
  email: string;
  displayName?: string;
  isAdmin: boolean;
  isSuspended?: boolean;
  createdAt: string;
  profile?: Profile;
}

export interface Profile {
  id: string;
  userId: string;
  bio?: string;
  interests: string[];
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Match {
  id: string;
  user1Id: string;
  user2Id: string;
  user1: Pick<User, 'id' | 'username' | 'profile'>;
  user2: Pick<User, 'id' | 'username' | 'profile'>;
  status: 'PENDING' | 'ACTIVE' | 'ENDED';
  matchedAt: string;
  endedAt?: string;
  endedBy?: string;
  endReason?: string;
}

export interface ChatRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromUser: Pick<User, 'id' | 'username' | 'profile'>;
  toUser: Pick<User, 'id' | 'username' | 'profile'>;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  createdAt: string;
  respondedAt?: string;
  match?: { id: string; status: string };
}

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  sender: Pick<User, 'id' | 'username'>;
  content: string;
  createdAt: string;
  readAt?: string;
}

export interface Block {
  id: string;
  blockerId: string;
  blockedId: string;
  blocked: Pick<User, 'id' | 'username' | 'profile'>;
  reason?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reportedId: string;
  reporter: Pick<User, 'id' | 'username' | 'email'>;
  reported: Pick<User, 'id' | 'username' | 'email' | 'isSuspended'>;
  reason: 'HARASSMENT' | 'INAPPROPRIATE_CONTENT' | 'SPAM' | 'FAKE_PROFILE' | 'SAFETY_CONCERN' | 'OTHER';
  details?: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolution?: string;
}

export interface RevealConsent {
  id: string;
  matchId: string;
  userId: string;
  consented: boolean;
  createdAt: string;
}

export interface RevealStatus {
  requested: boolean;
  myConsent: boolean;
  otherConsent: boolean;
  bothConsented: boolean;
}

export interface RevealedIdentity {
  displayName: string;
}

export interface EventSettings {
  id: string;
  registrationOpen: boolean;
  matchingEnabled: boolean;
  maxMatchesPerUser: number;
  chatRequestExpiry: number;
  updatedAt: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  totalMatches: number;
  activeMatches: number;
  pendingMatches: number;
  totalMessages: number;
  messagesLast24h: number;
  pendingReports: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}