import { spawn } from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const useShell = process.platform === 'win32'
const children = ['dev:api', 'dev:web'].map((script) => {
  const child = spawn(npm, ['run', script], { stdio: 'inherit', shell: useShell })
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${script} terminou com código ${code}.`)
      shutdown(code)
    }
  })
  return child
})

let stopping = false
function shutdown(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) if (!child.killed) child.kill('SIGTERM')
  process.exitCode = code
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
