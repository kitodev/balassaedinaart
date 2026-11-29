// Starts Medusa inside the Vercel container.
//
// Vercel gives a new container about 27 seconds to accept TCP connections on $PORT, and a cold Medusa needs longer
// than that to load. So this small server listens on $PORT at once, starts Medusa on an internal port, and holds
// incoming requests until Medusa answers /health; then it simply forwards everything.
// No dependencies: plain Node.js.
import { spawn } from "node:child_process"
import http from "node:http"
import net from "node:net"

const PUBLIC_PORT = Number(process.env.PORT || 80)
const INTERNAL_PORT = Number(process.env.MEDUSA_INTERNAL_PORT || 9000)
const startedAt = Date.now()

/** Logs (without the password) which database Medusa will use and whether it can be reached, for the runtime logs. */
function checkDatabase() {
  const raw = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  if (!raw) return console.error("Database check: neither DATABASE_URL_UNPOOLED nor DATABASE_URL is set")
  let url
  try {
    url = new URL(raw.trim())
  } catch {
    return console.error("Database check: the database URL is not a valid URL (check for quotes or a leading 'NAME=')")
  }
  const port = Number(url.port || 5432)
  const began = Date.now()
  const socket = net.connect({ host: url.hostname, port, timeout: 10_000 })
  socket.on("connect", () => {
    console.log(`Database check: ${url.hostname}:${port}/${url.pathname.slice(1)} reachable in ${Date.now() - began} ms`)
    socket.destroy()
  })
  socket.on("timeout", () => {
    console.error(`Database check: no answer from ${url.hostname}:${port} within 10 s`)
    socket.destroy()
  })
  socket.on("error", (error) => console.error(`Database check: ${url.hostname}:${port} failed: ${error.message}`))
}
checkDatabase()

const medusa = spawn("npx", ["medusa", "start"], {
  env: { ...process.env, PORT: String(INTERNAL_PORT) },
  stdio: "inherit",
})
medusa.on("exit", (code, signal) => {
  console.error(`Medusa stopped (code ${code}, signal ${signal})`)
  process.exit(code ?? 1)
})
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => medusa.kill(signal))

let ready = false
const waiting = []
const whenReady = () => (ready ? Promise.resolve() : new Promise((resolve) => waiting.push(resolve)))

async function waitForMedusa() {
  while (!ready) {
    try {
      const response = await fetch(`http://127.0.0.1:${INTERNAL_PORT}/health`)
      if (response.ok) {
        ready = true
        console.log(`Medusa is ready after ${((Date.now() - startedAt) / 1000).toFixed(1)} s`)
        waiting.splice(0).forEach((resolve) => resolve())
        return
      }
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}
waitForMedusa()

http
  .createServer(async (request, response) => {
    await whenReady()
    const upstream = http.request(
      {
        host: "127.0.0.1",
        port: INTERNAL_PORT,
        method: request.method,
        path: request.url,
        headers: request.headers,
      },
      (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.headers)
        answer.pipe(response)
      },
    )
    upstream.on("error", (error) => {
      console.error("Forwarding to Medusa failed:", error.message)
      if (!response.headersSent) response.writeHead(502, { "content-type": "text/plain" })
      response.end("Backend unavailable")
    })
    request.pipe(upstream)
  })
  .listen(PUBLIC_PORT, () => console.log(`Listening on port ${PUBLIC_PORT}; starting Medusa on ${INTERNAL_PORT}`))
