// The branch exchange of cross-host work (docs/PRD 跨主机智能体团队, FR-05, HC-01): the executor
// commits to its own branch from the current HEAD and never pushes; the initiator fetches that
// branch once into a temporary remote-tracking ref, so no worktree, HEAD, index or merge is touched
// before the leader explicitly merges.

// A branch name derived only from ids, so no repository name or user text ever rides in a ref.
export function remoteWorkBranch(squadRunId: string, workId: string): string {
  return `antumi/${squadRunId.slice(0, 8)}-${workId.slice(0, 8)}`
}

export function isRemoteWorkBranch(branch: unknown): branch is string {
  return typeof branch === 'string' && /^antumi\/[0-9a-f]{1,8}-[0-9a-f]{1,8}$/i.test(branch)
}
