"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  CategoryOverrides,
  FetchProgress,
  FetchStatus,
  GitHubRepo,
  RateLimitInfo,
} from "@/types";
import { Download, Lock, RotateCcw, Star, Zap } from "lucide-react";
import { toast } from "sonner";

import {
  trackCategorySelected,
  trackDemoLoaded,
  trackFetchFailed,
  trackRepoMoved,
  trackSearchUsed,
  trackStarsFetched,
  trackStatusFiltered,
  trackTokenPrompted,
} from "@/lib/analytics";
import {
  categorizeRepos,
  countReposByStatus,
  filterRepos,
  filterReposByStatus,
  sortRepos,
  type Category,
  type SortOption,
  type StatusFilter,
} from "@/lib/categories";
import { DEMO_REPOS, DEMO_USERNAME } from "@/lib/demo-data";
import { fetchStarredRepos } from "@/lib/github";
import { Button } from "@/components/ui/button";
import { CategoryGrid } from "@/components/category-grid";
import { RepoDndProvider } from "@/components/dnd-provider";
import { DroppableCategory } from "@/components/droppable-category";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ExportModal } from "@/components/export-modal";
import { FilterControls } from "@/components/filter-controls";
import { GitHubStars } from "@/components/github-stars";
import { ProgressIndicator } from "@/components/progress-indicator";
import { RateLimitIndicator } from "@/components/rate-limit-indicator";
import { ThemeToggle } from "@/components/theme-toggle";
import { TokenInput } from "@/components/token-input";
import { UsernameInput } from "@/components/username-input";

const SESSION_STORAGE_KEY = "starcorn:session";

interface SessionData {
  username: string;
  repos: GitHubRepo[];
  categoryOverrides: CategoryOverrides;
  isPartial?: boolean;
  requiresToken?: boolean;
  error?: string | null;
}

export default function Home() {
  const [status, setStatus] = useState<FetchStatus>("idle");
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [progress, setProgress] = useState<FetchProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPartial, setIsPartial] = useState(false);
  const [username, setUsername] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [requiresToken, setRequiresToken] = useState(false);
  const [isOrganization, setIsOrganization] = useState(false);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("stars-desc");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [categoryOverrides, setCategoryOverrides] = useState<CategoryOverrides>({});
  const [isHydrated, setIsHydrated] = useState(false);
  const categorySectionRef = useRef<HTMLDivElement>(null);
  const hasTrackedSearch = useRef(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const data: SessionData = JSON.parse(saved);
        setUsername(data.username);
        setUsernameInput(data.username);
        setRepos(data.repos);
        setCategoryOverrides(data.categoryOverrides);
        setIsPartial(data.isPartial ?? false);
        setRequiresToken(data.requiresToken ?? false);
        setError(data.error ?? null);
        setStatus("success");
        setTimeout(() => {
          toast(
            <span>
              Restored <span className="text-primary font-semibold">{data.username}</span>&apos;s
              stars
            </span>,
            { icon: "✨" }
          );
        }, 100);
      }
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated || repos.length === 0 || username === DEMO_USERNAME) return;
    const data: SessionData = {
      username,
      repos,
      categoryOverrides,
      isPartial,
      requiresToken,
      error,
    };
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, [isHydrated, username, repos, categoryOverrides, isPartial, requiresToken, error]);

  const hasManualOverrides = Object.keys(categoryOverrides).length > 0;

  const categories = useMemo(
    () => categorizeRepos(repos, categoryOverrides),
    [repos, categoryOverrides]
  );

  const statusCounts = useMemo(() => countReposByStatus(repos), [repos]);

  const applyFilters = useCallback(
    (list: GitHubRepo[]) =>
      sortRepos(filterRepos(filterReposByStatus(list, statusFilter), searchQuery), sortOption),
    [statusFilter, searchQuery, sortOption]
  );

  const filteredCategories = useMemo(
    (): Category[] => categories.map((cat) => ({ ...cat, repos: applyFilters(cat.repos) })),
    [categories, applyFilters]
  );

  const allReposFiltered = useMemo(() => applyFilters(repos), [repos, applyFilters]);

  const selectedCategoryData = useMemo(() => {
    if (selectedCategory === null) {
      return { name: "All", repos: allReposFiltered };
    }
    return filteredCategories.find((cat) => cat.name === selectedCategory) || null;
  }, [filteredCategories, selectedCategory, allReposFiltered]);

  const handleCategorySelect = useCallback(
    (categoryName: string) => {
      if (categoryName === "__all__" || categoryName === selectedCategory) {
        setSelectedCategory(null);
      } else {
        setSelectedCategory(categoryName);
        trackCategorySelected(categoryName);
      }
      setTimeout(() => {
        categorySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    },
    [selectedCategory]
  );

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim() && !hasTrackedSearch.current) {
      hasTrackedSearch.current = true;
      trackSearchUsed();
    }
  }, []);

  const handleStatusChange = useCallback((status: StatusFilter) => {
    setStatusFilter(status);
    if (status !== "all") trackStatusFiltered(status);
  }, []);

  const handleMoveRepo = useCallback(
    (repoFullName: string, targetCategory: string) => {
      const currentCategory = categories.find((cat) =>
        cat.repos.some((r) => r.full_name === repoFullName)
      )?.name;

      if (currentCategory === targetCategory) return;

      setCategoryOverrides((prev) => ({
        ...prev,
        [repoFullName]: targetCategory,
      }));
      trackRepoMoved(targetCategory);

      const repoName = repoFullName.split("/")[1] || repoFullName;
      toast(
        <span>
          Moved <span className="text-primary font-semibold">{repoName}</span> to{" "}
          <span className="text-primary font-semibold">{targetCategory}</span>
        </span>,
        {
          icon: "📦",
          action: {
            label: "Undo",
            onClick: () => {
              setCategoryOverrides((prev) => {
                const updated = { ...prev };
                delete updated[repoFullName];
                return updated;
              });
            },
          },
        }
      );
    },
    [categories]
  );

  const handleResetOrganization = useCallback(() => {
    setCategoryOverrides({});
  }, []);

  const handleFetch = useCallback(
    async (inputUsername: string) => {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setUsername(inputUsername);
      setStatus("fetching");
      setRepos([]);
      setError(null);
      setIsPartial(false);
      setRequiresToken(false);
      setIsOrganization(false);
      setSelectedCategory(null);
      setSearchQuery("");
      setStatusFilter("all");
      hasTrackedSearch.current = false;
      setCategoryOverrides({});
      setProgress({
        currentPage: 0,
        totalPages: 1,
        fetchedCount: 0,
        estimatedTotal: 0,
      });

      const result = await fetchStarredRepos(inputUsername, token, (p) => {
        setProgress(p);
      });

      setRepos(result.repos);
      setIsPartial(result.isPartial);
      setRateLimit(result.rateLimit);

      if (result.requiresToken) {
        setRequiresToken(true);
        trackTokenPrompted(result.estimatedTotal);
      }
      if (result.isOrganization) {
        setIsOrganization(true);
      }

      if (result.error && result.repos.length === 0) {
        setError(result.error);
        setStatus("error");
        if (result.errorReason) trackFetchFailed(result.errorReason);
      } else if (result.error) {
        setError(result.error);
        setStatus("success");
        trackStarsFetched(result.repos.length, result.isPartial);
      } else {
        setStatus("success");
        trackStarsFetched(result.repos.length, result.isPartial);
      }
    },
    [token]
  );

  const handleRetry = () => {
    if (username) {
      handleFetch(username);
    }
  };

  const handleLoadDemo = useCallback(() => {
    setUsername(DEMO_USERNAME);
    setRepos(DEMO_REPOS);
    setStatus("success");
    setCategoryOverrides({});
    setSelectedCategory(null);
    setSearchQuery("");
    trackDemoLoaded();
    toast("Loaded demo data", { icon: "🎮" });
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="bg-primary/5 absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-4">
        <nav className="mb-8 flex items-center justify-between">
          <GitHubStars />
          <ThemeToggle />
        </nav>

        <header className="mb-12 text-center">
          <div className="border-primary/20 bg-primary/5 text-primary mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm">
            <Star className="h-4 w-4" />
            No authentication required
          </div>

          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
            <span className="from-foreground via-foreground to-primary bg-gradient-to-r bg-clip-text text-transparent">
              starcorn
            </span>
          </h1>

          <p className="text-muted-foreground mx-auto mt-4 max-w-lg text-lg">
            Organize and export your GitHub starred repositories.
            <br />
            <span className="text-foreground/80">Zero auth. Fully private. Instant.</span>
          </p>
        </header>

        <div className="mx-auto w-full max-w-xl space-y-4">
          <UsernameInput
            value={usernameInput}
            onValueChange={setUsernameInput}
            onSubmit={handleFetch}
            isLoading={status === "fetching"}
            fetchedUsername={
              status === "success" && username !== DEMO_USERNAME ? username : undefined
            }
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <TokenInput
              onTokenChange={setToken}
              disabled={status === "fetching"}
              required={requiresToken}
            />
            {rateLimit && <RateLimitIndicator rateLimit={rateLimit} />}
            {status === "idle" && !rateLimit && (
              <p className="text-muted-foreground text-sm">
                or{" "}
                <button
                  onClick={handleLoadDemo}
                  className="text-primary cursor-pointer underline-offset-4 hover:underline"
                >
                  try a demo
                </button>
              </p>
            )}
          </div>
        </div>

        {status === "idle" && (
          <div className="mx-auto mt-16 grid max-w-3xl gap-4 sm:grid-cols-3">
            <FeatureCard
              icon={<Lock className="h-5 w-5" />}
              title="100% Private"
              description="Your stars stay in your browser. No account, no server."
            />
            <FeatureCard
              icon={<Download className="h-5 w-5" />}
              title="Export Formats"
              description="Download as Markdown, JSON, or CSV for your workflow."
            />
            <FeatureCard
              icon={<Zap className="h-5 w-5" />}
              title="Instant Results"
              description="Just enter a username. No signup, no OAuth, no friction."
            />
          </div>
        )}

        <div className="mt-8 flex w-full flex-col items-center gap-8">
          {status === "fetching" && progress && <ProgressIndicator progress={progress} />}

          {status === "error" && error && <ErrorState message={error} onRetry={handleRetry} />}

          {status === "success" && repos.length === 0 && (
            <EmptyState username={username} isOrganization={isOrganization} />
          )}

          {status === "success" && repos.length > 0 && (
            <div className="w-full space-y-6">
              {isPartial && error && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200/90">
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="text-muted-foreground text-sm">
                    {repos.length} {repos.length === 1 ? "repository" : "repositories"} across{" "}
                    {categories.filter((c) => c.repos.length > 0).length} categories
                  </span>
                  {username === DEMO_USERNAME && (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-400">
                      Demo
                    </span>
                  )}
                  {hasManualOverrides && (
                    <span className="text-muted-foreground text-sm">
                      <span className="text-primary">
                        ({Object.keys(categoryOverrides).length} manually organized)
                      </span>
                    </span>
                  )}
                  <div className="flex items-center gap-2 sm:ml-auto">
                    {hasManualOverrides && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleResetOrganization}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Reset
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExportModalOpen(true)}
                      className="cursor-pointer"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Export
                    </Button>
                  </div>
                </div>

                <FilterControls
                  searchQuery={searchQuery}
                  onSearchChange={handleSearchChange}
                  sortOption={sortOption}
                  onSortChange={setSortOption}
                  statusFilter={statusFilter}
                  onStatusChange={handleStatusChange}
                  statusCounts={statusCounts}
                />
              </div>

              <RepoDndProvider onMoveRepo={handleMoveRepo}>
                <CategoryGrid
                  categories={filteredCategories}
                  selectedCategory={selectedCategory}
                  onCategorySelect={handleCategorySelect}
                  totalRepos={allReposFiltered.length}
                />

                {selectedCategoryData && (
                  <DroppableCategory ref={categorySectionRef} category={selectedCategoryData} />
                )}
              </RepoDndProvider>

              <ExportModal
                open={exportModalOpen}
                onOpenChange={setExportModalOpen}
                username={username}
                categories={categories}
                totalRepos={repos.length}
              />
            </div>
          )}
        </div>

        <footer className="text-muted-foreground mt-auto pt-16 text-center text-sm">
          <p>
            Data fetched directly from{" "}
            <a
              href="https://docs.github.com/en/rest/activity/starring"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground/70 underline-offset-4 hover:underline"
            >
              GitHub API
            </a>
            {" · "}
            <Link href="/how-it-works" className="text-primary underline-offset-4 hover:underline">
              How it works
            </Link>
          </p>
        </footer>
      </main>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group border-border/50 bg-card/50 hover:border-border hover:bg-card rounded-xl border p-5 transition-colors">
      <div className="bg-primary/10 text-primary mb-3 inline-flex rounded-lg p-2">{icon}</div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
  );
}
