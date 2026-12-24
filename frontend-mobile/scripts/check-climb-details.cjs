/* global __dirname */
// Run with node scripts/check-climb-details.cjs. No live API or credentials used.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const { QueryClient, MutationObserver, QueryObserver } = require('@tanstack/react-query')

function load(file, globals = {}, imports = {}) {
  const exports = {}
  const source = ts.transpileModule(
    fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText
  vm.runInNewContext(source, {
    exports, require: (name) => imports[name] ?? require(name),
    process: { env: { EXPO_PUBLIC_API_URL: 'https://example.invalid/' } },
    AbortController, setTimeout, clearTimeout, console, ...globals,
  })
  return exports
}

async function main() {
  let expire
  let requestSignal
  let timersCleared = 0
  const setupClient = (fetch) => load('services/api/client.ts', {
    fetch,
    setTimeout: (callback, delay) => {
      assert.equal(delay, 30_000)
      expire = callback
      return 1
    },
    clearTimeout: () => { timersCleared++ },
  }, { './http-request': { httpRequest: fetch } }).apiClient

  const stalled = setupClient((url, options) => {
    assert.equal(url, 'https://example.invalid/me/climbs/second')
    assert.equal(options.headers.Authorization, 'Bearer access')
    requestSignal = options.signal
    // Deliberately ignore abort, as a stalled native request might.
    return new Promise(() => {})
  })
  const pending = stalled('/me/climbs/second', { accessToken: 'access' })
  expire()
  await assert.rejects(pending, /Request timed out/)
  assert.equal(requestSignal.aborted, true)
  assert.equal(timersCleared, 1)

  const controller = new AbortController()
  const cancelled = stalled('/me/climbs/second', {
    accessToken: 'access', signal: controller.signal,
  })
  controller.abort()
  await assert.rejects(cancelled, /Request cancelled/)
  assert.equal(requestSignal.aborted, true)

  const slowBody = setupClient(async () => ({
    ok: true, status: 200, json: () => new Promise(() => {}),
  }))
  const bodyPending = slowBody('/me/climbs/second', { accessToken: 'access' })
  await Promise.resolve()
  expire()
  await assert.rejects(bodyPending, /Request timed out/)

  const working = setupClient(async () => ({
    ok: true, status: 200, json: async () => ({ id: 'second' }),
  }))
  assert.equal((await working('/me/climbs/second', { accessToken: 'access' })).id, 'second')

  // Exercise the real XHR transport and API client together. A hanging global
  // fetch must never be used for either list reads or entry reads/writes.
  const requests = []
  class FakeXHR {
    headers = {}
    open(method, url) { this.method = method; this.url = url }
    setRequestHeader(name, value) { this.headers[name] = value }
    send(body) { this.body = body; requests.push(this) }
    abort() { this.aborted = true; this.onabort?.() }
    respond(status, body) {
      this.status = status
      this.responseText = body
      this.onload()
    }
  }
  const transport = load('services/api/http-request.ts', {
    XMLHttpRequest: FakeXHR,
    fetch: () => { throw new Error('Global fetch must not be used') },
  })
  const nativeClient = setupClient(transport.httpRequest)
  const services = load('services/api/climbs.ts', {}, { './client': { apiClient: nativeClient } })
  const list = services.getMyClimbs('access', 0)
  let xhr = requests.at(-1)
  assert.equal(xhr.url, 'https://example.invalid/me/climbs?page=0&limit=100')
  assert.equal(xhr.headers.Authorization, 'Bearer access')
  xhr.respond(200, JSON.stringify({ climbs: [{ id: 'first' }, { id: 'second' }], nextPage: null }))
  assert.equal((await list).climbs[1].id, 'second')
  assert.equal(xhr.onload, null)

  const detail = services.getClimbById('access', 'second')
  xhr = requests.at(-1)
  assert.equal(xhr.url, 'https://example.invalid/me/climbs/second')
  xhr.respond(200, '{"id":"second"}')
  assert.equal((await detail).id, 'second')

  const edit = services.updateClimb('access', 'second', { notes: 'Edited' })
  xhr = requests.at(-1)
  assert.equal(xhr.method, 'PATCH')
  assert.equal(xhr.headers['Content-Type'], 'application/json')
  assert.equal(JSON.parse(xhr.body).notes, 'Edited')
  xhr.respond(200, '{"id":"second","notes":"Edited"}')
  assert.equal((await edit).notes, 'Edited')

  const unauthorized = nativeClient('/me/climbs', { accessToken: 'access' })
  requests.at(-1).respond(401, '{"error":"Sign in"}')
  await assert.rejects(unauthorized, /Please sign in again/)
  const invalidJson = nativeClient('/me/climbs', { accessToken: 'access' })
  requests.at(-1).respond(200, 'truncated JSON')
  await assert.rejects(invalidJson, /JSON/)
  const empty = nativeClient('/me/climbs/second', { method: 'DELETE', accessToken: 'access' })
  requests.at(-1).respond(204, '')
  assert.equal(await empty, undefined)

  const timedOut = services.getMyClimbs('access', 0)
  xhr = requests.at(-1)
  expire()
  await assert.rejects(timedOut, /Request timed out/)
  assert.equal(xhr.aborted, true)
  assert.equal(xhr.onload, null)
  const previousCount = requests.length
  await assert.rejects(services.getClimbById('access', 'second', controller.signal), /Request cancelled/)
  assert.equal(requests.length, previousCount)
  const networkFailure = services.getMyClimbs('access', 0)
  requests.at(-1).onerror()
  await assert.rejects(networkFailure, /Network request failed/)

  const waitingForHeaders = services.updateClimb('access', 'second', { notes: 'Changed' })
  expire()
  await assert.rejects(waitingForHeaders, /PATCH, waiting for response.*may have been saved/)
  const waitingForBody = services.updateClimb('access', 'second', { notes: 'Changed' })
  xhr = requests.at(-1)
  xhr.readyState = 2
  xhr.onreadystatechange()
  expire()
  await assert.rejects(waitingForBody, /PATCH, receiving response/)

  const client = new QueryClient()
  const { climbKeys } = load('lib/query-keys.ts')
  const first = { id: 'first', notes: 'First entry' }
  const second = { id: 'second', notes: 'Second entry' }
  const updatedAt = Date.now() - 20_000
  client.setQueryData(climbKeys.myClimbs('owner'), {
    pages: [{ climbs: [first], nextPage: 1 }, { climbs: [second], nextPage: null }],
    pageParams: [0, 1],
  }, { updatedAt })
  let token = 'fresh-access-token'
  let request
  const { useClimbDetails: getOptions } = load('hooks/useClimbDetails.ts', {}, {
    '@/lib/query-keys': { climbKeys },
    '@/providers/AuthProvider': { useAuth: () => ({
      getAccessToken: async () => token, isSignedIn: true, isLoading: false,
    }) },
    '@/services/api/climbs': { getClimbById: async (...args) => {
      request = args
      return second
    } },
    '@tanstack/react-query': { useQuery: (options) => options, useQueryClient: () => client },
  })
  const firstOptions = getOptions({ userId: 'owner', climbId: 'first' })
  const secondOptions = getOptions({ userId: 'owner', climbId: 'second' })
  assert.equal(await client.fetchQuery(firstOptions), first)
  assert.equal(await client.fetchQuery(secondOptions), second)
  assert.equal(client.getQueryState(secondOptions.queryKey).dataUpdatedAt, updatedAt)
  assert.equal(getOptions({ userId: 'other', climbId: 'second' }).initialData(), undefined)
  assert.equal(getOptions({ userId: 'owner', climbId: 'missing' }).initialData(), undefined)
  await secondOptions.queryFn({ signal: controller.signal })
  assert.equal(request[0], 'fresh-access-token')
  assert.equal(request[1], 'second')
  token = null
  await assert.rejects(secondOptions.queryFn({}), /Please sign in again/)

  const cache = load('lib/climb-cache.ts', {}, { './query-keys': { climbKeys } })
  let patchCount = 0
  let readCount = 0
  const saved = { ...second, notes: 'Saved edit', visibility: 'PRIVATE' }
  token = 'fresh-token-for-save'
  const { useUpdateClimb: getMutationOptions } = load('hooks/useUpdateClimb.ts', {}, {
    '@/lib/climb-cache': cache,
    '@/providers/AuthProvider': { useAuth: () => ({ getAccessToken: async () => token }) },
    '@/services/api/climbs': { updateClimb: async (accessToken, id) => {
      assert.equal(accessToken, 'fresh-token-for-save')
      assert.equal(id, 'second')
      patchCount++
      return saved
    } },
    '@tanstack/react-query': { useMutation: (options) => options, useQueryClient: () => client },
  })
  // An active detail screen must not trigger another GET or hold the successful
  // mutation open after the server has already returned the saved entry.
  const detailObserver = new QueryObserver(client, {
    queryKey: climbKeys.detail('owner', 'second'), staleTime: Infinity,
    queryFn: () => { readCount++; return new Promise(() => {}) },
  })
  const unsubscribe = detailObserver.subscribe(() => {})
  const mutation = new MutationObserver(client, getMutationOptions({ userId: 'owner', climbId: 'second' }))
  assert.equal(await mutation.mutate({ notes: 'Saved edit' }), saved)
  assert.equal(patchCount, 1)
  assert.equal(readCount, 0)
  assert.equal(client.getQueryData(climbKeys.detail('owner', 'second')).notes, saved.notes)
  assert.equal(client.getQueryData(climbKeys.myClimbs('owner')).pages[1].climbs[0].notes, saved.notes)
  assert.equal(client.getQueryData(climbKeys.myClimbs('owner')).pages[0].climbs[0], first)
  assert.equal(client.getQueryData(climbKeys.myClimbs('other')), undefined)
  token = null
  await assert.rejects(mutation.mutate({ notes: 'No auth' }), /must be signed in/)
  assert.equal(patchCount, 1)
  unsubscribe()
  client.clear()
  console.log('Climb regression checks passed: XHR list/detail/edit, timeout stages, cancellation/errors, fresh tokens, save cache updates/isolation without follow-up reads.')
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
