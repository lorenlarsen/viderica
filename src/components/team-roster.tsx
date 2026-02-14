"use client";

import { useState, useEffect, useCallback } from "react";
import { useGame } from "@/lib/game/context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  domain: string | null;
  isAdmin: boolean;
  isActive: boolean;
  joinedAt: string | null;
  invitedAt: string | null;
}

export function TeamRoster() {
  const { session } = useGame();
  const isAdmin = session?.isAdmin ?? false;

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [emailDomain, setEmailDomain] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const fetchTeam = useCallback(async () => {
    try {
      const res = await fetch("/api/team");
      if (!res.ok) return;
      const data = await res.json();
      setMembers(data.members ?? []);
      setInviteCode(data.inviteCode ?? null);
      setEmailDomain(data.emailDomain ?? null);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  async function copyInviteLink() {
    if (!inviteCode) return;
    const link = `${window.location.origin}/join/${inviteCode}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function regenerateCode() {
    setActionLoading("regenerate");
    try {
      const res = await fetch("/api/team/invite", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setInviteCode(data.inviteCode);
      }
    } catch {
      // silently fail
    } finally {
      setActionLoading(null);
    }
  }

  async function handleMemberAction(playerId: string, action: "set_admin" | "remove_admin" | "remove") {
    setActionLoading(playerId);
    try {
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, action }),
      });
      if (res.ok) {
        await fetchTeam();
      }
    } catch {
      // silently fail
    } finally {
      setActionLoading(null);
      setConfirmRemove(null);
    }
  }

  const activeMembers = members.filter((m) => m.isActive);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-neutral-500 text-sm">Loading team...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-neutral-100">Team</h1>
        <p className="text-sm text-neutral-500 mt-1">
          {activeMembers.length} member{activeMembers.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Invite Link Section (admin only) */}
      {isAdmin && inviteCode && (
        <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-neutral-200">Invite Link</h2>
            <Button
              variant="ghost"
              size="xs"
              onClick={regenerateCode}
              disabled={actionLoading === "regenerate"}
              className="text-neutral-500 hover:text-neutral-300"
            >
              {actionLoading === "regenerate" ? "Regenerating..." : "Regenerate"}
            </Button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={`${typeof window !== "undefined" ? window.location.origin : ""}/join/${inviteCode}`}
              className="flex-1 rounded-md bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm text-neutral-300 font-mono truncate"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={copyInviteLink}
              className="border-neutral-700 text-neutral-300 hover:bg-neutral-800 shrink-0"
            >
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>
          {emailDomain && (
            <p className="text-xs text-neutral-500">
              Anyone with a @{emailDomain} Google account can use this link to join.
            </p>
          )}
        </div>
      )}

      {/* Team Roster */}
      <div className="rounded-lg bg-neutral-900 border border-neutral-800 divide-y divide-neutral-800">
        {activeMembers.map((member) => {
          const isCurrentUser = member.id === session?.playerId;
          const isRemoving = confirmRemove === member.id;

          return (
            <div
              key={member.id}
              className={`px-4 py-3 flex items-center justify-between gap-4 ${
                isCurrentUser ? "bg-neutral-800/30" : ""
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-neutral-100 truncate">
                    {member.name}
                  </span>
                  {isCurrentUser && (
                    <span className="text-xs text-neutral-500">(you)</span>
                  )}
                </div>
                <p className="text-xs text-neutral-500 truncate">{member.email}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Game role badge */}
                <Badge
                  variant="outline"
                  className="border-neutral-700 text-neutral-400 text-xs capitalize"
                >
                  {member.role}
                </Badge>

                {/* Admin/Member badge */}
                {member.isAdmin ? (
                  <Badge className="bg-indigo-900/50 text-indigo-300 border-indigo-800 text-xs">
                    Admin
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-neutral-700 text-neutral-500 text-xs"
                  >
                    Member
                  </Badge>
                )}

                {/* Admin controls */}
                {isAdmin && !isCurrentUser && (
                  <div className="flex items-center gap-1 ml-2">
                    {member.isAdmin ? (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => handleMemberAction(member.id, "remove_admin")}
                        disabled={actionLoading === member.id}
                        className="text-neutral-500 hover:text-neutral-300 text-xs"
                      >
                        Demote
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => handleMemberAction(member.id, "set_admin")}
                        disabled={actionLoading === member.id}
                        className="text-neutral-500 hover:text-neutral-300 text-xs"
                      >
                        Make Admin
                      </Button>
                    )}

                    {isRemoving ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => handleMemberAction(member.id, "remove")}
                          disabled={actionLoading === member.id}
                          className="text-red-400 hover:text-red-300 text-xs"
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setConfirmRemove(null)}
                          className="text-neutral-500 hover:text-neutral-300 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setConfirmRemove(member.id)}
                        disabled={actionLoading === member.id}
                        className="text-neutral-500 hover:text-red-400 text-xs"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {activeMembers.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-neutral-500">No team members yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
