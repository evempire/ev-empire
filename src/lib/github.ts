import type { Product } from '@/types/product'

const GITHUB_API = 'https://api.github.com'

function getGithubConfig() {
  const token = process.env.GITHUB_TOKEN
  const owner = process.env.GITHUB_OWNER
  const repo = process.env.GITHUB_REPO
  const branch = process.env.GITHUB_BRANCH ?? 'main'

  if (!token || !owner || !repo) {
    throw new Error(
      'Missing GitHub configuration. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in your environment variables.'
    )
  }

  return { token, owner, repo, branch }
}

function githubHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

interface GitHubFileResponse {
  content: string
  sha: string
  encoding: string
}

export async function fetchProductsFromGitHub(): Promise<{ products: Product[]; sha: string }> {
  const file = await fetchDataFile('products.json')
  if (!file) throw new Error('Missing products.json on GitHub')
  return { products: file.data as Product[], sha: file.sha }
}

type DataFile = 'products.json' | 'locations.json'

export async function fetchDataFile(filename: DataFile, ref?: string) {
  const { token, owner, repo, branch } = getGithubConfig()

  const url = `${GITHUB_API}/repos/${owner}/${repo}/contents/data/${filename}?ref=${encodeURIComponent(ref ?? branch)}`
  const response = await fetch(url, {
    headers: githubHeaders(token),
    // No cache — always read latest
    cache: 'no-store',
  })

  if (response.status === 404) return null
  if (!response.ok) {
    const error = await response.text()
    console.error('[GitHub] Failed to fetch', filename, response.status, error)
    throw new Error(`GitHub API error: ${response.status}`)
  }

  const data: GitHubFileResponse = await response.json()

  if (data.encoding !== 'base64') {
    throw new Error('Unexpected encoding from GitHub API')
  }

  const decoded = Buffer.from(data.content, 'base64').toString('utf-8')
  return { data: JSON.parse(decoded) as unknown, sha: data.sha }
}

/**
 * Commit an updated products array to GitHub.
 */
export async function commitProductsToGitHub(
  products: Product[],
  sha: string,
  message: string
): Promise<void> {
  await commitDataFile('products.json', products, sha, message)
}

export class GitHubConflict extends Error {}

export interface ProductUpload {
  path: string
  bytes: Buffer
}

// Publish both files with a single fast-forward. A concurrent push cannot be overwritten.
export async function commitProductUpload(products: Product[], sha: string, message: string, upload: ProductUpload) {
  const { token, owner, repo, branch } = getGithubConfig()
  const base = `${GITHUB_API}/repos/${owner}/${repo}/git`
  async function git(endpoint: string, body?: object, method = body ? 'POST' : 'GET') {
    const response = await fetch(`${base}/${endpoint}`, {
      method,
      headers: githubHeaders(token),
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    if (response.status === 409 || (method === 'PATCH' && response.status === 422)) {
      throw new GitHubConflict()
    }
    if (!response.ok) throw new Error(`GitHub ${endpoint} failed: ${response.status}`)
    return response.json()
  }

  const ref = 'heads/' + branch.split('/').map(encodeURIComponent).join('/')
  const head = await git(`ref/${ref}`)
  const parent = head.object.sha
  const [commit, catalogue] = await Promise.all([
    git(`commits/${parent}`),
    fetchDataFile('products.json', parent),
  ])
  if (catalogue?.sha !== sha) throw new GitHubConflict()

  const blob = await git('blobs', { content: upload.bytes.toString('base64'), encoding: 'base64' })
  const tree = await git('trees', {
    base_tree: commit.tree.sha,
    tree: [
      { path: 'public' + upload.path, mode: '100644', type: 'blob', sha: blob.sha },
      { path: 'data/products.json', mode: '100644', type: 'blob', content: JSON.stringify(products, null, 2) + '\n' },
    ],
  })
  const next = await git('commits', { message, tree: tree.sha, parents: [parent] })
  await git(`refs/${ref}`, { sha: next.sha, force: false }, 'PATCH')
}

// Used only while the new static file is waiting for deployment.
export async function fetchUploadedImage(filename: string) {
  const { token, owner, repo, branch } = getGithubConfig()
  return fetch(`${GITHUB_API}/repos/${owner}/${repo}/contents/public/images/uploads/${filename}?ref=${encodeURIComponent(branch)}`, {
    headers: { ...githubHeaders(token), Accept: 'application/vnd.github.raw+json' },
    cache: 'no-store',
  })
}

export async function commitDataFile(
  filename: DataFile,
  records: unknown[],
  sha: string | undefined,
  message: string
) {
  const { token, owner, repo, branch } = getGithubConfig()

  const content = Buffer.from(JSON.stringify(records, null, 2) + '\n').toString('base64')

  const url = `${GITHUB_API}/repos/${owner}/${repo}/contents/data/${filename}`
  const body = {
    message,
    content,
    sha,
    branch,
  }

  const response = await fetch(url, {
    method: 'PUT',
    headers: githubHeaders(token),
    body: JSON.stringify(body),
  })

  if (response.status === 409) throw new GitHubConflict()
  if (!response.ok) {
    const error = await response.text()
    console.error('[GitHub] Failed to commit products.json:', response.status, error)
    throw new Error(`GitHub commit failed: ${response.status}`)
  }
}

/**
 * High-level helper: read current products, apply mutator fn, commit.
 */
export async function updateProductsOnGitHub(
  mutate: (products: Product[]) => Product[],
  commitMessage: string
): Promise<Product[]> {
  const { products, sha } = await fetchProductsFromGitHub()
  const updated = mutate(products)
  await commitProductsToGitHub(updated, sha, commitMessage)
  return updated
}
