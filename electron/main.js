
const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let mainWindow;
let pythonProcess;

const PORT = 5000;
const URL = `http://127.0.0.1:${PORT}`;

function startPython() {
    const isPackaged = app.isPackaged;

    const pythonPath = isPackaged
        ? path.join(process.resourcesPath, 'backend', 'FitManager.exe')
        : 'python';

    const scriptPath = path.join(__dirname, '..', 'app.py');

    pythonProcess = isPackaged
        ? spawn(pythonPath, [], { windowsHide: true })
        : spawn(pythonPath, [scriptPath], {
            cwd: path.join(__dirname, '..'),
            windowsHide: true
        });

    pythonProcess.stdout.on('data', data => {
        console.log(`Python: ${data}`);
    });

    pythonProcess.stderr.on('data', data => {
        console.error(`Python: ${data}`);
    });
}

async function waitForServer() {
    for (let i = 0; i < 60; i++) {
        try {
            const response = await fetch(URL);
            if (response.ok || response.status < 500) {
                return;
            }
        } catch (error) {
            // Сервер ещё запускается
        }

        await new Promise(resolve => setTimeout(resolve, 500));
    }

    throw new Error('Python-сервер не запустился');
}

async function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1100,
        minHeight: 700,

        title: 'FitManager',

        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    await mainWindow.loadURL(URL);
}

app.whenReady().then(async () => {
    try {
        startPython();
        await waitForServer();
        await createWindow();
    } catch (error) {
        console.error(error);
        app.quit();
    }
});

app.on('before-quit', () => {
    if (pythonProcess) {
        pythonProcess.kill();
    }
});

app.on('window-all-closed', () => {
    app.quit();
});
