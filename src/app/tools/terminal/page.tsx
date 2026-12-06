'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Terminal,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Trash2,
  Download,
  Play,
  FolderOpen,
  Cpu,
  User,
  Wrench,
  CheckCircle2,
  CornerDownLeft,
} from 'lucide-react';

interface TerminalEntry {
  id: number;
  cwd: string;
  command: string;
  output: React.ReactNode;
  plainText: string;
}

interface VirtualFile {
  type: 'file' | 'dir';
  content?: string;
  children?: Record<string, VirtualFile>;
}

const INITIAL_FS: Record<string, VirtualFile> = {
  'README.md': {
    type: 'file',
    content: `# Isuru Sameera — Software Architect & Founder @ Vevra Tech
- 7+ years building high-throughput .NET, Next.js, and IoT/POS systems
- Flagship: Colombo Lotus Tower Ticketing & POS (15,000+ daily visitors)
- Type 'skills', 'vevra', 'lotus', or 'contact' to explore.`,
  },
  'package.json': {
    type: 'file',
    content: `{
  "name": "adins-developer-shell",
  "version": "3.0.0",
  "stack": ["Next.js 16", "React 19", "TypeScript", ".NET 8", "Zebra ZPL"],
  "status": "online"
}`,
  },
  'notes.txt': {
    type: 'file',
    content: `Quick tip: Try Tab autocomplete, Up/Down arrows for history, and Ctrl+L to clear!`,
  },
  projects: {
    type: 'dir',
    children: {
      'lotus-pos.cs': {
        type: 'file',
        content: `// High-concurrency Barcode Wristband Validator (<12ms)
public async Task<ValidationResult> ValidateGateAsync(string ticketCode) {
    return await _gateService.VerifyAndLogAsync(ticketCode);
}`,
      },
      'vevra-cloud.ts': {
        type: 'file',
        content: `export const vevraAgency = {
  location: "Colombo, Sri Lanka",
  focus: ["Enterprise Web Apps", "POS & Hardware IoT", "Cloud Architecture"],
  website: "https://adins.lk"
};`,
      },
    },
  },
};

const KNOWN_COMMANDS = [
  'help',
  'whoami',
  'skills',
  'vevra',
  'lotus',
  'contact',
  'neofetch',
  'ls',
  'pwd',
  'cd',
  'cat',
  'tree',
  'mkdir',
  'touch',
  'echo',
  'uname',
  'date',
  'env',
  'git',
  'node',
  'dotnet',
  'python',
  'uuid',
  'base64',
  'calc',
  'ping',
  'history',
  'clear',
];

const QUICK_GROUPS: Array<{
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  commands: Array<{ label: string; cmd: string }>;
}> = [
  {
    title: 'Portfolio & Profile',
    icon: User,
    commands: [
      { label: 'help', cmd: 'help' },
      { label: 'neofetch', cmd: 'neofetch' },
      { label: 'skills', cmd: 'skills' },
      { label: 'vevra', cmd: 'vevra' },
      { label: 'lotus', cmd: 'lotus' },
      { label: 'contact', cmd: 'contact' },
    ],
  },
  {
    title: 'Filesystem & OS',
    icon: FolderOpen,
    commands: [
      { label: 'ls -la', cmd: 'ls -la' },
      { label: 'tree', cmd: 'tree' },
      { label: 'cat README.md', cmd: 'cat README.md' },
      { label: 'pwd', cmd: 'pwd' },
      { label: 'uname -a', cmd: 'uname -a' },
      { label: 'env', cmd: 'env' },
    ],
  },
  {
    title: 'Dev & Utilities',
    icon: Wrench,
    commands: [
      { label: 'git status', cmd: 'git status' },
      { label: 'git log', cmd: 'git log' },
      { label: 'uuid', cmd: 'uuid' },
      { label: 'base64 adins.lk', cmd: 'base64 adins.lk' },
      { label: 'calc 256 * 1024', cmd: 'calc 256 * 1024' },
      { label: 'ping adins.lk', cmd: 'ping adins.lk' },
    ],
  },
];

export default function TerminalToolPage() {
  const [fs, setFs] = useState<Record<string, VirtualFile>>(() => JSON.parse(JSON.stringify(INITIAL_FS)));
  const [cwdParts, setCwdParts] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 1,
      cwd: '~',
      command: 'welcome',
      plainText: 'Welcome to adins.lk Interactive Developer Shell v3.0.0. Type help to list commands.',
      output: (
        <div className="space-y-1 text-emerald-400">
          <p className="font-bold">🚀 Welcome to adins.lk Interactive Developer Shell v3.0.0</p>
          <p className="text-slate-400 text-xs">
            Type <span className="text-white font-bold">help</span>, use <span className="text-white font-bold">Tab</span> to autocomplete, <span className="text-white font-bold">↑ / ↓</span> for history, or click any quick command on the left.
          </p>
        </div>
      ),
    },
  ]);

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef<number>(2);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const cwdDisplay = cwdParts.length === 0 ? '~' : `~/${cwdParts.join('/')}`;

  const getDirAt = (parts: string[], root = fs): Record<string, VirtualFile> | null => {
    let curr = root;
    for (const p of parts) {
      const node = curr[p];
      if (!node || node.type !== 'dir' || !node.children) return null;
      curr = node.children;
    }
    return curr;
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map((a) => a.replace(/^"(.*)"$/, '$1'));

    if (cmd === 'clear') {
      setEntries([]);
      setInput('');
      setHistoryIdx(-1);
      return;
    }

    let output: React.ReactNode = null;
    let plainText = '';
    const currentDir = getDirAt(cwdParts) || {};

    switch (cmd) {
      case 'help':
        plainText = 'Commands: help, whoami, skills, vevra, lotus, contact, neofetch, ls, cd, pwd, cat, tree, mkdir, touch, echo, git, node, dotnet, uuid, base64, calc, ping, history, clear';
        output = (
          <div className="space-y-1.5 text-slate-300 text-xs">
            <p className="text-emerald-400 font-bold">Available Shell Commands:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <p><span className="text-white font-bold">skills / vevra / lotus / contact</span> — Portfolio &amp; architecture</p>
              <p><span className="text-white font-bold">neofetch / whoami</span> — System &amp; developer summary</p>
              <p><span className="text-white font-bold">ls [-la] / cd / pwd / tree</span> — Navigate virtual filesystem</p>
              <p><span className="text-white font-bold">cat / touch / mkdir / echo</span> — Read &amp; create virtual files</p>
              <p><span className="text-white font-bold">git status / git log</span> — Simulated repository state</p>
              <p><span className="text-white font-bold">uuid / base64 / calc / ping</span> — Offline developer utilities</p>
              <p><span className="text-white font-bold">history / clear</span> — Command history &amp; screen reset</p>
            </div>
          </div>
        );
        break;

      case 'whoami':
        plainText = 'visitor@adins.lk (Guest Developer)';
        output = <p className="text-cyan-300">visitor@adins.lk <span className="text-slate-400">(role: developer-guest)</span></p>;
        break;

      case 'skills':
        plainText = 'Backend: C#, .NET 8, ASP.NET Core, Python, Node.js | DB: SQL Server, MongoDB, SQLite | IoT: Raspberry Pi, Zebra ZPL | Frontend: Next.js 16, React 19, TypeScript';
        output = (
          <div className="space-y-1 text-slate-300">
            <p className="text-emerald-400 font-bold">⚡ Core Engineering Stack (7+ Years):</p>
            <p>• Backend: <span className="text-cyan-300">C#, .NET 8, ASP.NET Core API, Python, Node.js</span></p>
            <p>• Databases: <span className="text-purple-300">MS SQL Server, MongoDB, Prisma SQLite</span></p>
            <p>• Hardware/IoT: <span className="text-amber-300">Raspberry Pi, Zebra ZPL, ESC/POS Thermal Printers</span></p>
            <p>• Frontend: <span className="text-teal-300">Next.js 16, React 19, TypeScript, Tailwind CSS</span></p>
          </div>
        );
        break;

      case 'vevra':
        plainText = 'Vevra Tech — Software & Digital Agency building enterprise web apps, cloud architecture, and POS integrations.';
        output = (
          <div className="space-y-1 text-slate-300">
            <p className="text-purple-400 font-bold">🚀 Vevra Tech (Software &amp; Digital Agency):</p>
            <p>• Founder &amp; Director building enterprise web applications, cloud architecture, and POS integrations for businesses in Sri Lanka &amp; internationally.</p>
          </div>
        );
        break;

      case 'lotus':
        plainText = 'Colombo Lotus Tower Ticketing System: 15,000+ daily visitors, <12ms API throughput.';
        output = (
          <div className="space-y-1 text-slate-300">
            <p className="text-cyan-400 font-bold">🗼 Colombo Lotus Tower Ticketing System:</p>
            <p>• High-concurrency POS &amp; barcode wristband validation handling 15,000+ daily visitors with &lt;12ms API throughput.</p>
          </div>
        );
        break;

      case 'contact':
        plainText = 'Email: hello@adins.lk | LinkedIn: linkedin.com/in/isurunuwan-adins';
        output = (
          <div className="space-y-1 text-slate-300">
            <p className="text-emerald-400 font-bold">📬 Direct Connectivity:</p>
            <p>• Email: <span className="text-white">hello@adins.lk</span></p>
            <p>• Web: <span className="text-cyan-300">https://adins.lk</span></p>
            <p>• LinkedIn: <span className="text-cyan-300">linkedin.com/in/isurunuwan-adins</span></p>
          </div>
        );
        break;

      case 'neofetch':
        plainText = 'OS: AdinsWebOS 3.0 | Host: adins.lk | Shell: devsh 3.0 | Stack: Next.js 16 + .NET 8';
        output = (
          <div className="flex flex-col sm:flex-row gap-4 text-xs font-mono">
            <pre className="text-emerald-400 leading-tight font-bold">
{`   ___       ___
  / _ | ____/ (_)__  ___
 / __ |/ _  / / _ \\(_-<
/_/ |_|\\_,_/_/_//_/___/`}
            </pre>
            <div className="space-y-0.5 text-slate-300">
              <p><span className="text-emerald-400 font-bold">visitor@adins.lk</span></p>
              <p className="text-slate-500">-----------------</p>
              <p><span className="text-cyan-300 font-bold">OS:</span> AdinsWebOS 3.0 (Offline Sandbox)</p>
              <p><span className="text-cyan-300 font-bold">Shell:</span> devsh 3.0.0</p>
              <p><span className="text-cyan-300 font-bold">Runtime:</span> Next.js 16 / React 19 / TypeScript</p>
              <p><span className="text-cyan-300 font-bold">Backend:</span> .NET 8 / C# / Node.js</p>
              <p><span className="text-cyan-300 font-bold">Location:</span> Colombo, Sri Lanka 🇱🇰</p>
            </div>
          </div>
        );
        break;

      case 'pwd':
        plainText = `/home/visitor${cwdParts.length ? '/' + cwdParts.join('/') : ''}`;
        output = <p className="text-slate-200">{plainText}</p>;
        break;

      case 'ls': {
        const showHidden = args.some((a) => a.includes('a') || a.includes('l'));
        const names = Object.keys(currentDir);
        plainText = names.join('  ');
        output = (
          <div className={showHidden ? 'space-y-0.5 text-xs' : 'flex flex-wrap gap-4 text-xs'}>
            {showHidden && <p className="text-slate-500">total {names.length}</p>}
            {names.map((name) => {
              const item = currentDir[name];
              return showHidden ? (
                <p key={name} className="font-mono">
                  <span className="text-slate-500">{item.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'}  visitor  </span>
                  <span className={item.type === 'dir' ? 'text-blue-400 font-bold' : 'text-slate-200'}>
                    {name}{item.type === 'dir' ? '/' : ''}
                  </span>
                </p>
              ) : (
                <span key={name} className={item.type === 'dir' ? 'text-blue-400 font-bold' : 'text-slate-200'}>
                  {name}{item.type === 'dir' ? '/' : ''}
                </span>
              );
            })}
          </div>
        );
        break;
      }

      case 'tree': {
        const lines: string[] = [cwdDisplay];
        const walk = (dir: Record<string, VirtualFile>, prefix: string) => {
          const keys = Object.keys(dir);
          keys.forEach((k, idx) => {
            const isLast = idx === keys.length - 1;
            const node = dir[k];
            lines.push(`${prefix}${isLast ? '└── ' : '├── '}${k}${node.type === 'dir' ? '/' : ''}`);
            if (node.type === 'dir' && node.children) {
              walk(node.children, prefix + (isLast ? '    ' : '│   '));
            }
          });
        };
        walk(currentDir, '');
        plainText = lines.join('\n');
        output = <pre className="text-slate-300 text-xs leading-relaxed">{plainText}</pre>;
        break;
      }

      case 'cd': {
        const target = args[0];
        if (!target || target === '~') {
          setCwdParts([]);
          plainText = '';
          output = null;
        } else if (target === '..') {
          setCwdParts((prev) => prev.slice(0, -1));
          plainText = '';
          output = null;
        } else {
          const node = currentDir[target.replace(/\/$/, '')];
          if (node && node.type === 'dir') {
            setCwdParts((prev) => [...prev, target.replace(/\/$/, '')]);
            plainText = '';
            output = null;
          } else {
            plainText = `cd: no such directory: ${target}`;
            output = <p className="text-rose-400">{plainText}</p>;
          }
        }
        break;
      }

      case 'cat': {
        const file = args[0];
        if (!file) {
          plainText = 'usage: cat <filename>';
          output = <p className="text-amber-400">{plainText}</p>;
        } else {
          const node = currentDir[file];
          if (!node) {
            plainText = `cat: ${file}: No such file`;
            output = <p className="text-rose-400">{plainText}</p>;
          } else if (node.type === 'dir') {
            plainText = `cat: ${file}: Is a directory`;
            output = <p className="text-rose-400">{plainText}</p>;
          } else {
            plainText = node.content || '';
            output = <pre className="text-slate-200 text-xs whitespace-pre-wrap">{plainText}</pre>;
          }
        }
        break;
      }

      case 'mkdir': {
        const dirName = args[0];
        if (!dirName) {
          plainText = 'usage: mkdir <dirname>';
          output = <p className="text-amber-400">{plainText}</p>;
        } else {
          setFs((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const dir = getDirAt(cwdParts, clone);
            if (dir && !dir[dirName]) dir[dirName] = { type: 'dir', children: {} };
            return clone;
          });
          plainText = `Created directory ${dirName}/`;
          output = <p className="text-emerald-400">{plainText}</p>;
        }
        break;
      }

      case 'touch': {
        const fileName = args[0];
        if (!fileName) {
          plainText = 'usage: touch <filename>';
          output = <p className="text-amber-400">{plainText}</p>;
        } else {
          setFs((prev) => {
            const clone = JSON.parse(JSON.stringify(prev));
            const dir = getDirAt(cwdParts, clone);
            if (dir && !dir[fileName]) dir[fileName] = { type: 'file', content: '' };
            return clone;
          });
          plainText = `Created file ${fileName}`;
          output = <p className="text-emerald-400">{plainText}</p>;
        }
        break;
      }

      case 'echo':
        plainText = args.join(' ');
        output = <p className="text-slate-200">{plainText}</p>;
        break;

      case 'uname':
        plainText = 'AdinsWebOS 3.0.0 browser-sandbox x86_64 GNU/Linux';
        output = <p className="text-slate-200">{plainText}</p>;
        break;

      case 'date':
        plainText = new Date().toString();
        output = <p className="text-slate-200">{plainText}</p>;
        break;

      case 'env':
        plainText = 'USER=visitor\nSHELL=/bin/devsh\nHOST=adins.lk\nNODE_ENV=production\nLANG=en_US.UTF-8';
        output = <pre className="text-cyan-300 text-xs">{plainText}</pre>;
        break;

      case 'git':
        if (args[0] === 'status') {
          plainText = 'On branch main\nYour branch is up to date with origin/main.\nnothing to commit, working tree clean';
          output = (
            <div className="text-xs space-y-0.5 text-slate-300">
              <p>On branch <span className="text-emerald-400 font-bold">main</span></p>
              <p>Your branch is up to date with &apos;origin/main&apos;.</p>
              <p className="text-emerald-400">nothing to commit, working tree clean</p>
            </div>
          );
        } else if (args[0] === 'log') {
          plainText = 'a9f31c2 feat: upgrade developer tools suite\n8b12e04 perf: optimize lotus gate validation\n4c09a11 init: adins.lk portfolio v3';
          output = (
            <div className="text-xs space-y-0.5 text-slate-300">
              <p><span className="text-amber-400">a9f31c2</span> feat: upgrade developer tools suite</p>
              <p><span className="text-amber-400">8b12e04</span> perf: optimize lotus gate validation</p>
              <p><span className="text-amber-400">4c09a11</span> init: adins.lk portfolio v3</p>
            </div>
          );
        } else {
          plainText = 'usage: git [status|log]';
          output = <p className="text-amber-400">{plainText}</p>;
        }
        break;

      case 'node':
        plainText = 'v22.11.0';
        output = <p className="text-emerald-400">{plainText}</p>;
        break;

      case 'dotnet':
        plainText = '.NET 8.0.11 (ASP.NET Core Runtime)';
        output = <p className="text-purple-300">{plainText}</p>;
        break;

      case 'python':
        plainText = 'Python 3.12.7';
        output = <p className="text-cyan-300">{plainText}</p>;
        break;

      case 'uuid': {
        const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
        plainText = id;
        output = <p className="text-emerald-400 font-bold">{id}</p>;
        break;
      }

      case 'base64': {
        const txt = args.join(' ');
        if (!txt) {
          plainText = 'usage: base64 <text>';
          output = <p className="text-amber-400">{plainText}</p>;
        } else {
          try {
            plainText = btoa(unescape(encodeURIComponent(txt)));
            output = <p className="text-cyan-300">{plainText}</p>;
          } catch {
            plainText = 'Encoding error';
            output = <p className="text-rose-400">{plainText}</p>;
          }
        }
        break;
      }

      case 'calc': {
        const expr = args.join(' ');
        if (!expr || !/^[0-9+\-*/().%\s]+$/.test(expr)) {
          plainText = 'usage: calc <arithmetic expression, e.g. 256 * 1024>';
          output = <p className="text-amber-400">{plainText}</p>;
        } else {
          try {
            const val = Function(`"use strict"; return (${expr})`)();
            plainText = `${expr} = ${val}`;
            output = <p className="text-emerald-400 font-bold">{plainText}</p>;
          } catch {
            plainText = 'Invalid expression';
            output = <p className="text-rose-400">{plainText}</p>;
          }
        }
        break;
      }

      case 'ping': {
        const host = args[0] || 'adins.lk';
        plainText = `PING ${host}: 64 bytes icmp_seq=1 ttl=57 time=11.4 ms\n64 bytes icmp_seq=2 ttl=57 time=10.8 ms\n--- ${host} ping statistics --- 2 packets transmitted, 2 received, 0% packet loss`;
        output = (
          <div className="text-xs text-slate-300 space-y-0.5">
            <p>PING {host} (104.21.48.1): 56 data bytes</p>
            <p>64 bytes from {host}: icmp_seq=0 ttl=57 <span className="text-emerald-400">time=11.4 ms</span></p>
            <p>64 bytes from {host}: icmp_seq=1 ttl=57 <span className="text-emerald-400">time=10.8 ms</span></p>
            <p className="text-slate-400">2 packets transmitted, 2 packets received, 0.0% packet loss</p>
          </div>
        );
        break;
      }

      case 'history':
        plainText = cmdHistory.map((c, i) => `${i + 1}  ${c}`).join('\n');
        output = (
          <div className="text-xs text-slate-300 space-y-0.5">
            {cmdHistory.length === 0 ? (
              <p className="text-slate-500">No commands in history yet.</p>
            ) : (
              cmdHistory.map((c, i) => (
                <p key={i}>
                  <span className="text-slate-500 mr-3">{i + 1}</span>
                  {c}
                </p>
              ))
            )}
          </div>
        );
        break;

      default:
        plainText = `devsh: command not found: ${cmd}. Type 'help' for available commands.`;
        output = (
          <p className="text-rose-400">
            devsh: command not found: <span className="font-bold">{cmd}</span>. Type <span className="text-white font-bold">help</span> for available commands.
          </p>
        );
        break;
    }

    const newEntry: TerminalEntry = {
      id: nextIdRef.current++,
      cwd: cwdDisplay,
      command: trimmed,
      output,
      plainText,
    };

    setEntries((prev) => [...prev, newEntry]);
    setCmdHistory((prev) => [...prev, trimmed]);
    setHistoryIdx(-1);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = historyIdx === -1 ? cmdHistory.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === -1) return;
      if (historyIdx >= cmdHistory.length - 1) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(cmdHistory[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.trimStart();
      if (!val.includes(' ')) {
        const match = KNOWN_COMMANDS.find((c) => c.startsWith(val.toLowerCase()));
        if (match) setInput(match + ' ');
      } else {
        const tokens = val.split(' ');
        const last = tokens[tokens.length - 1];
        const dir = getDirAt(cwdParts) || {};
        const match = Object.keys(dir).find((k) => k.startsWith(last));
        if (match) {
          tokens[tokens.length - 1] = match;
          setInput(tokens.join(' '));
        }
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setEntries([]);
    }
  };

  const handleExportLog = () => {
    const text = entries
      .map((e) => `visitor@adins.lk:${e.cwd}$ ${e.command}\n${e.plainText}`)
      .join('\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dev-shell-session.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported session log (.TXT)');
  };

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      {/* TOP BAR */}
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Tools</span>
            <span className="sm:hidden">Tools</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-emerald-500 shrink-0" />
              Interactive Developer Shell Simulator
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              Virtual Filesystem • Tab Autocomplete • ↑↓ History • 100% Offline
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExportLog}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:border-emerald-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden sm:inline">Export Log</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEntries([]);
              showToast('Terminal cleared');
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:border-rose-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT RAIL */}
        <aside
          className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 transition-all duration-200 ${
            railCollapsed ? 'w-[52px]' : 'w-[252px]'
          }`}
        >
          <div className="p-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-500" /> Quick Commands
              </span>
            )}
            <button
              type="button"
              onClick={() => setRailCollapsed((v) => !v)}
              className="p-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-slate-500 ml-auto cursor-pointer"
              title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {!railCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {QUICK_GROUPS.map((grp) => {
                const Icon = grp.icon;
                return (
                  <div key={grp.title} className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 px-1">
                      <Icon className="w-3 h-3 text-emerald-500" />
                      {grp.title}
                    </div>
                    <div className="space-y-1">
                      {grp.commands.map((item) => (
                        <button
                          key={item.cmd}
                          type="button"
                          onClick={() => {
                            runCommand(item.cmd);
                            inputRef.current?.focus();
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-mono font-semibold text-[#475569] dark:text-slate-300 hover:bg-[#ECFDF5] dark:hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between cursor-pointer transition-all"
                        >
                          <span className="truncate">{item.label}</span>
                          <Play className="w-3 h-3 opacity-50 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* TERMINAL WORKSPACE */}
        <main className="flex-1 flex flex-col overflow-hidden p-3 sm:p-5 min-w-0">
          {toastMsg && (
            <div className="fixed top-20 right-6 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </div>
          )}

          {/* Mobile Quick Command Bar */}
          <div className="flex md:hidden gap-1.5 overflow-x-auto pb-2.5 shrink-0">
            {['help', 'neofetch', 'skills', 'ls -la', 'tree', 'git status', 'uuid', 'clear'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  runCommand(cmd);
                  inputRef.current?.focus();
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-[11px] font-mono font-semibold"
              >
                {cmd}
              </button>
            ))}
          </div>

          <div
            onClick={() => inputRef.current?.focus()}
            className="flex-1 rounded-2xl overflow-hidden bg-[#0D1117] border border-slate-800 shadow-2xl flex flex-col cursor-text"
          >
            {/* Window Chrome */}
            <div className="h-10 shrink-0 bg-[#161B22] border-b border-slate-800 px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-xs font-mono text-slate-400">
                  visitor@adins.lk: {cwdDisplay} — devsh
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                Tab: autocomplete • ↑↓: history • Ctrl+L: clear
              </span>
            </div>

            {/* Scrollable Output */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 font-mono text-[13px] space-y-3.5 text-slate-200">
              {entries.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-emerald-400 font-bold">visitor@adins.lk</span>
                    <span className="text-slate-500">:</span>
                    <span className="text-blue-400 font-bold">{item.cwd}</span>
                    <span className="text-slate-400">$</span>
                    <span className="text-white font-semibold">{item.command}</span>
                  </div>
                  {item.output && <div className="pl-2 sm:pl-4 border-l-2 border-slate-800">{item.output}</div>}
                </div>
              ))}

              {/* Active Prompt */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runCommand(input);
                }}
                className="flex items-center gap-1.5 pt-1"
              >
                <span className="text-emerald-400 font-bold shrink-0">visitor@adins.lk</span>
                <span className="text-slate-500 shrink-0">:</span>
                <span className="text-blue-400 font-bold shrink-0">{cwdDisplay}</span>
                <span className="text-slate-400 shrink-0">$</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  autoFocus
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Type a command (e.g. help, neofetch, ls, cat README.md)..."
                  className="flex-1 bg-transparent text-white font-semibold outline-none placeholder:text-slate-600 min-w-0"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  Run <CornerDownLeft className="w-3 h-3" />
                </button>
              </form>
              <div ref={bottomRef} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
