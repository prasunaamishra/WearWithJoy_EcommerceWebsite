const { spawn } = require('node:child_process')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const services = [
  {
    name: 'backend',
    cwd: path.join(root, 'backend'),
    args: ['--watch', 'server.js', '--dev'],
  },
  {
    name: 'frontend',
    cwd: path.join(root, 'frontend'),
    args: [path.join('node_modules', 'vite', 'bin', 'vite.js')],
  },
]

let stopping = false
const children = services.map(({ cwd, args, name }) => {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' })

  child.on('error', (error) => {
    console.error(`Could not start ${name}:`, error.message)
    stop(1)
  })

  child.on('exit', (code) => {
    if (!stopping) {
      stop(code ?? 1)
    }
  })

  return child
})

function stop(exitCode) {
  if (stopping) return
  stopping = true
  process.exitCode = exitCode
  for (const child of children) {
    if (child.exitCode === null && !child.killed) {
      child.kill()
    }
  }
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
