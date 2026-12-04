if (!process.stdin.isTTY || !process.stdin.setRawMode) throw new Error('Run this launcher directly in your local terminal. Do not pipe a token or put it in a command argument.');

async function readCredential() {
  process.stdout.write('GitHub fine-grained token with Copilot Requests permission (hidden; never saved): ');
  return new Promise((resolve, reject) => {
    let credential = '';
    const cleanup = () => { process.stdin.off('data', onData); process.stdin.setRawMode(false); process.stdin.pause(); process.stdout.write('\n'); };
    const onData = chunk => {
      for (const character of chunk) {
        if (character === '\u0003') { cleanup(); credential = ''; reject(new Error('Sign-in cancelled.')); return; }
        if (character === '\r' || character === '\n') { cleanup(); resolve(credential); credential = ''; return; }
        if (character === '\u007f' || character === '\b') credential = credential.slice(0, -1);
        else if (/^[A-Za-z0-9_]$/.test(character) && credential.length < 512) credential += character;
      }
    };
    process.stdin.setEncoding('utf8');
    process.stdin.setRawMode(true);
    process.stdin.on('data', onData);
    process.stdin.resume();
  });
}

const credential = await readCredential();
if (!credential.startsWith('github_pat_')) throw new Error('Use a fine-grained GitHub token with Copilot Requests permission. Classic tokens are unsupported.');
process.env.COPILOT_GITHUB_TOKEN = credential;
process.argv.push('--dev');
try {
  await import('../server/index.mjs');
} finally {
  delete process.env.COPILOT_GITHUB_TOKEN;
}