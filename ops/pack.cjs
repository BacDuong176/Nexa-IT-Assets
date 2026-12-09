const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const release = path.resolve(process.argv[2]);
const runtime = path.resolve(process.argv[3]);
const app = path.join(release, 'app');
const exe = path.join(release, 'runtime');
fs.mkdirSync(release);
fs.mkdirSync(app);
fs.mkdirSync(exe);

function copy(source, destination = source, target = app, filter) {
  fs.cpSync(path.join(root, source), path.join(target, destination), { recursive: true, filter });
}
for (const name of ['LICENSE', 'package.json', 'next.config.js', 'public', 'prisma/schema.prisma']) copy(name);
copy('ops', 'ops', app, source => ![
  'NexaPilot-Launcher.exe', 'NexaPilot-Launcher-Licenses.txt', 'NexaLauncherRuntime', '__pycache__',
].includes(path.basename(source)));
copy('.next', '.next', app, source => !['cache','trace','trace-build','diagnostics','types','dev'].some(dir => source === path.join(root, '.next', dir)));
copy('node_modules/.prisma');
for (const name of [
  'Install-Nexa.ps1', 'Install-Nexa.cmd', 'Install-Nexa-LAN.cmd', 'Restore-Nexa.ps1', 'Restore-Nexa.cmd',
  'Export-NexaBackups.ps1', 'Export-NexaBackups.cmd', 'Status-NexaPilot.ps1',
  'Open-NexaPilot-Status.cmd', 'Stop-NexaPilot.cmd', 'Start-NexaPilot.cmd', 'Uninstall-NexaPilot.ps1', 'Uninstall-NexaPilot.cmd',
  'NexaPilot-Launcher.exe', 'NexaPilot-Launcher-Licenses.txt',
]) copy('ops/' + name, name, release);
copy('ops/NexaLauncherRuntime', 'NexaLauncherRuntime', release);
copy('README-PILOT.md','README-PILOT.md',release);

const lock = JSON.parse(fs.readFileSync('package-lock.json','utf8'));
const roots = new Set();
for (const [key, data] of Object.entries(lock.packages)) {
  if (!key.startsWith('node_modules/') || data.dev) continue;
  const match = key.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/);
  if (match && fs.existsSync(match[0])) roots.add(match[0]);
}
for (const pkg of roots) copy(pkg);
for (const name of ['node.exe', 'Node-LICENSE.txt', 'WinSW-x64.exe', 'WinSW-LICENSE.txt']) fs.copyFileSync(path.join(runtime,name),path.join(exe,name));
console.log('Payload staged with',roots.size,'runtime package directories.');
