"use client";

import { useState } from "react";
import { AlertCircle, ExternalLink, Loader2, Star } from "lucide-react";

import { validateUsername } from "@/lib/github";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GitHubIcon } from "@/components/icons";

interface UsernameInputProps {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (username: string) => void;
  isLoading: boolean;
  fetchedUsername?: string;
}

export function UsernameInput({
  value,
  onValueChange,
  onSubmit,
  isLoading,
  fetchedUsername,
}: UsernameInputProps) {
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateUsername(value);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    onSubmit(value.trim());
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onValueChange(e.target.value);
    if (error) setError(null);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col gap-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <div className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 flex -translate-y-1/2 items-center gap-1">
              <GitHubIcon className="h-4 w-4" />
            </div>
            <Input
              type="text"
              value={value}
              onChange={handleChange}
              placeholder="GitHub username"
              disabled={isLoading}
              className={`h-12 pl-10 text-base ${fetchedUsername ? "pr-10" : ""}`}
              aria-invalid={!!error}
            />
            {fetchedUsername && (
              <a
                href={`https://github.com/${fetchedUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
                title={`View ${fetchedUsername}'s profile`}
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
          <Button type="submit" disabled={isLoading || !value.trim()} className="h-12 px-6">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Fetching...
              </>
            ) : (
              <>
                <Star className="mr-2 h-4 w-4" />
                Fetch Stars
              </>
            )}
          </Button>
        </div>
        {error && (
          <p className="text-destructive flex items-center gap-1.5 text-sm">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
