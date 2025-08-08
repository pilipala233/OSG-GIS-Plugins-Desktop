const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

// 检查是否是开发环境
const isDev = !app.isPackaged;

const historyPath = path.join(app.getPath('userData'), 'history.json');
// 读取历史记录
function loadHistory() {
  try {
    if (fs.existsSync(historyPath)) {
      return JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    }
  } catch (error) {
    console.error('读取历史记录失败:', error);
  }
  return { recentFileDirs: "", recentDirs: "" };
}

// 保存历史记录
function saveHistory(history) {
  try {
    fs.writeFileSync(historyPath, JSON.stringify(history));
  } catch (error) {
    console.error('保存历史记录失败:', error);
  }
}

// 开发环境下启用热更新
if (isDev) {
  const reload = require('electron-reload');
  reload(__dirname, {
    electron: path.join(__dirname, 'node_modules', '.bin', 'electron'), // 指定 Electron 可执行文件路径
    ignored: /node_modules|[\/\\]\.|test.*|tools.*/ // 忽略 node_modules、隐藏文件和输出目录
  });
}

app.whenReady().then(() => {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false, // 禁用web安全策略以支持Cesium
      allowRunningInsecureContent: true,
    },
  });
  // 监听键盘事件
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12') {
      mainWindow.webContents.openDevTools();
      event.preventDefault(); // 阻止默认行为
    }
    else if(input.key === 'F5'){
      mainWindow.reload();
      event.preventDefault(); // 阻止默认行为
    }
  });
  // 移除菜单栏
  Menu.setApplicationMenu(null);

  mainWindow.loadFile('index.html');
});

// 监听渲染进程的文件选择请求
ipcMain.on('open-file-dialog', async (event) => {
  const history = loadHistory();
  const lastFileDir = history.recentFileDirs; // 获取最近使用的文件目录

  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    defaultPath: lastFileDir // 设置默认打开路径
  });
  if (!result.canceled) {
    const filePath = result.filePaths[0];
    // 保存选择文件所在的目录
    const dirPath = path.dirname(filePath);
    // 使用 recentFileDirs 存储文件选择历史
    history.recentFileDirs = dirPath;
    saveHistory(history);
    return event.reply('selected-file', result.filePaths[0]);
  }
  return null;
});

// 打开文件夹选择对话框
ipcMain.on('open-directory-dialog', (event) => {
  const history = loadHistory();
  const lastDir = history.recentDirs; // 获取最近使用的文件夹目录

  dialog.showOpenDialog({
    properties: ['openDirectory'],
    defaultPath: lastDir // 设置默认打开路径
  }).then((result) => {
    if (!result.canceled) {
      const dirPath = result.filePaths[0];
      // 使用 recentDirs 存储文件夹选择历史
      history.recentDirs = dirPath;
      saveHistory(history);
      event.reply('selected-directory', dirPath);
    }
  });
});

// 添加保存文件对话框
ipcMain.on('save-file-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog({
    filters: options.filters || []
  });
  
  if (!result.canceled) {
    event.reply('selected-save-file', result.filePath);
  }
});

// 为每个工具注册处理函数
const tools = ['model23dtiles', 'b3dm2gltf', 'simplifier', 'texturepacker'];

tools.forEach(toolName => {
  ipcMain.on(`run-${toolName}`, (event, params) => {
    const exePath = !app.isPackaged
      ? path.join(__dirname, 'tools', `${toolName}.exe`)
      : path.join(process.resourcesPath, 'tools', `${toolName}.exe`);

    if (!fs.existsSync(exePath)) {
      event.reply('tool-error', `错误：未找到可执行文件 ${exePath}`);
      return;
    }

    const child = spawn(exePath, getToolArgs(toolName, params), {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });

    child.stdout.on('data', (data) => {
      event.reply('tool-output', data.toString());
    });

    child.stderr.on('data', (data) => {
      event.reply('tool-error', data.toString());
    });

    child.on('close', (code) => {
      event.reply('tool-close', code);
    });
  });
});

// 打开文件夹
ipcMain.on('open-folder', (event, folderPath) => {
  if (fs.existsSync(folderPath)) {
    shell.showItemInFolder(folderPath);
  } else {
    shell.openPath(path.dirname(folderPath));
  }
});

// 根据工具名获取对应的命令行参数
function getToolArgs(toolName, params) {
  switch (toolName) {
    case 'model23dtiles':
      const args = [
        '-i', params.inputPath,
        '-o', params.outputDir,
        '-tf', params.textureFormat,
        '-t', params.tilingType,
        '-maxTextureWidth', params.maxTextureWidth.toString(),
        '-maxTextureHeight', params.maxTextureHeight.toString(),
        '-maxTextureAtlasWidth', params.maxTextureAtlasWidth.toString(),
        '-maxTextureAtlasHeight', params.maxTextureAtlasHeight.toString(),
        '-ratio', params.ratio.toString(),
        '-translationX', params.translationX.toString(),
        '-translationY', params.translationY.toString(),
        '-translationZ', params.translationZ.toString(),
        '-scaleX', params.scaleX.toString(),
        '-scaleY', params.scaleY.toString(),
        '-scaleZ', params.scaleZ.toString(),
        '-upAxis', params.upAxis,
        '-maxTriangleCount', params.maxTriangleCount.toString(),
        '-maxDrawcallCommandCount', params.maxDrawcallCount.toString()
      ];

      // 添加顶点压缩参数（如果不是none）
      if (params.vertexFormat && params.vertexFormat !== 'none') {
        args.push('-vf', params.vertexFormat);
        
        // 添加压缩级别参数
        if (params.compressLevel && params.compressLevel !== 'none') {
          args.push('-compressLevel', params.compressLevel);
        }
      }

      // 添加坐标系参数
      if (params.coordMode === 'epsg' && params.epsg) {
        args.push('-epsg', params.epsg.toString());
      } else {
        args.push('-lat', params.latitude.toString());
        args.push('-lng', params.longitude.toString());
        args.push('-height', params.height.toString());
      }

      // 添加特殊选项开关
      if (params.recomputeNormal) {
        args.push('-recomputeNormal');
      }
      
      if (params.unlit) {
        args.push('-unlit');
      }

      return args;
    
    case 'b3dm2gltf':
      return [
        '-i', params.inputPath,
        '-o', params.outputPath
      ];
    
    case 'simplifier':
      const simplifierArgs = [
        '-i', params.inputPath,
        '-o', params.outputPath,
        '-ratio', params.ratio.toString()
      ];
      
      if (params.aggressive) {
        simplifierArgs.push('-aggressive');
      }
      
      return simplifierArgs;
    
    case 'texturepacker':
      return [
        '-i', params.inputPath,
        '-o', params.outputPath,
        '-width', params.width.toString(),
        '-height', params.height.toString()
      ];
    
    default:
      return [];
  }
}