export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  language: string | null;
  topics: string[];
  owner: {
    login: string;
    avatar_url: string;
  };
  pushed_at: string | null;
  starred_at: string;
  archived: boolean;
  fork: boolean;
  private: boolean;
}

export interface FetchProgress {
  currentPage: number;
  totalPages: number;
  fetchedCount: number;
  estimatedTotal: number;
}

export interface RateLimitInfo {
  remaining: number;
  limit: number;
  resetAt: Date;
}

export type FetchErrorReason =
  | "not_found"
  | "rate_limit"
  | "access_denied"
  | "invalid_token"
  | "network"
  | "api_error";

export interface FetchResult {
  repos: GitHubRepo[];
  isPartial: boolean;
  error?: string;
  errorReason?: FetchErrorReason;
  requiresToken?: boolean;
  estimatedTotal?: number;
  rateLimit?: RateLimitInfo;
  isOrganization?: boolean;
}

export type FetchStatus = "idle" | "fetching" | "success" | "error";

export type CategoryOverrides = Record<string, string>;
