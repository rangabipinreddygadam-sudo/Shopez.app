const { exec } = require('child_process');

const frontendUrl = 'http://localhost:5173';
const healthUrl = 'http://localhost:5000/api/health';

const waitForApp = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const healthResponse = await fetch(healthUrl);
      const frontendResponse = await fetch(frontendUrl);
      if (healthResponse.ok && frontendResponse.ok) {
        console.log(`VYNZO is ready: ${frontendUrl}`);
        if (process.platform === 'win32') exec(`start "" "${frontendUrl}"`);
        if (process.platform === 'darwin') exec(`open "${frontendUrl}"`);
        if (process.platform === 'linux') exec(`xdg-open "${frontendUrl}"`);
          setInterval(() => {}, 1000);
        return;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  console.error('VYNZO did not become ready within 30 seconds');
};

waitForApp();
