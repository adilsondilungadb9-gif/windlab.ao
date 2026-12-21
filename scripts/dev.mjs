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
function stopChild(child) {
  if (!child.pid || child.exitCode !== null) return
  if (process.platform === 'win32') {
    const killer = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    killer.on('error', () => child.kill('SIGTERM'))
    return
  }
  child.kill('SIGTERM')
}

function shutdown(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) stopChild(child)
  process.exitCode = code
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
