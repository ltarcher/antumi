import { describe, expect, it } from 'vitest'
import { PEER_SSH_OPTIONS } from './peer-ssh'
import { isRemoteWorkBranch, remoteWorkBranch } from './remote-work-branch'
import { fetchRemoteWorkBranch, remoteBranchFetchArgs, remoteBranchRef, resolveLocalRepo } from './remote-work-branch-fetch'
import { Rejection } from './rejection'

const uuid = (n: number) => `${String(n).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`

describe('remote work branch exchange (FR-05/HC-01)', () => {
  it('names the branch from the run and work ids only', () => {
    const branch = remoteWorkBranch(uuid(1), uuid(2))
    expect(branch).toBe('antumi/00000001-00000002')
    expect(isRemoteWorkBranch(branch)).toBe(true)
    expect(isRemoteWorkBranch('main')).toBe(false)
    expect(isRemoteWorkBranch('antumi/../../etc/passwd')).toBe(false)
  })

  it('builds a fixed read-only fetch command with a temporary remote-tracking ref', () => {
    const { args, env } = remoteBranchFetchArgs({
      peerTarget: 'dev@studio',
      remoteRepoPath: '/secret/executor/project',
      branch: 'antumi/00000001-00000002',
      peerId: uuid(3),
      workId: uuid(2),
      localRepoPath: '/home/me/project'
    })
    expect(args).toEqual([
      '-C', '/home/me/project',
      'fetch', '--no-tags', '--quiet',
      'dev@studio:/secret/executor/project',
      `antumi/00000001-00000002:${remoteBranchRef(uuid(3), uuid(2))}`
    ])
    expect(env.GIT_SSH_COMMAND).toContain('BatchMode=yes')
    expect(env.GIT_SSH_COMMAND).toContain('ConnectTimeout=15')
    for (const option of PEER_SSH_OPTIONS) expect(env.GIT_SSH_COMMAND).toContain(option)
    // Never merge, push, prune or write a worktree.
    expect(args).not.toContain('merge')
    expect(args).not.toContain('push')
    expect(args).not.toContain('checkout')
  })

  it('rejects a fetch whose branch or ref contains anything outside the ids', () => {
    const fields = {
      peerTarget: 'dev@studio', remoteRepoPath: '/repo', branch: 'main',
      peerId: uuid(3), workId: uuid(2), localRepoPath: '/local'
    }
    expect(() => remoteBranchFetchArgs(fields)).toThrow(Rejection)
    expect(() => remoteBranchFetchArgs({ ...fields, branch: 'antumi/00000001-00000002; rm -rf /', peerId: '../../evil' })).toThrow(Rejection)
  })

  it('does not leak the executor path in a failed fetch', async () => {
    const secret = '/private/executor/repo'
    await expect(fetchRemoteWorkBranch({
      peerTarget: 'dev@studio', remoteRepoPath: secret,
      branch: 'antumi/00000001-00000002', peerId: uuid(3), workId: uuid(2), localRepoPath: '/local/repo'
    }, async () => { throw new Error(`fatal: could not read from ${secret}`) })).rejects.toMatchObject({
      reason: 'branch-fetch-failed',
      detail: expect.not.stringContaining(secret)
    })
  })

  it('redacts a normalized spelling of the executor path too (P2)', async () => {
    const secret = '/private/executor/repo'
    await expect(fetchRemoteWorkBranch({
      peerTarget: 'dev@studio', remoteRepoPath: secret,
      branch: 'antumi/00000001-00000002', peerId: uuid(3), workId: uuid(2), localRepoPath: '/local/repo'
    }, async () => { throw new Error(`fatal: could not read from dev@studio:${secret}/`) })).rejects.toMatchObject({
      reason: 'branch-fetch-failed',
      detail: expect.not.stringContaining('private')
    })
  })

  it('matches the local checkout by directory name and only when unambiguous', () => {
    expect(resolveLocalRepo('/remote/work/project', ['/home/me/other', '/home/me/project'])).toBe('/home/me/project')
    expect(resolveLocalRepo('/remote/work/project', ['/a/project', '/b/project'])).toBeNull()
    expect(resolveLocalRepo('/remote/work/project', ['/home/me/other'])).toBeNull()
  })
})
