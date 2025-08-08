const { ipcRenderer } = require('electron');
const output = document.getElementById('output');
const inputFile = document.getElementById('input-file');
const chooseInputFile = document.getElementById('choose-input-file');
const outputDir = document.getElementById('output-dir');
const chooseOutputDir = document.getElementById('choose-output-dir');
const submitButton = document.getElementById('execute-button');
const vertexFormatSelect = document.getElementById('vertex-format');
const compressLevelSelect = document.getElementById('compress-level');
const upAxisSelect = document.getElementById('up-axis');
const coordModeSelect = document.getElementById('coord-mode');
const epsgGroup = document.getElementById('epsg-group');

// 预览相关变量
const previewSection = document.getElementById('preview-section');
const previewButton = document.getElementById('preview-button');
const cesiumContainer = document.getElementById('cesiumContainer');
let viewer = null;
let currentOutputPath = null;

// Tab切换功能
document.addEventListener('DOMContentLoaded', function() {
  // 确保初始状态正确
  document.querySelectorAll('.tool-form').forEach(f => f.classList.remove('active'));
  document.getElementById('model23dtiles-form').classList.add('active');
  
  // 初始化预览区域显示状态
  updatePreviewSectionVisibility('model23dtiles');
  
  document.querySelectorAll('.tab-item').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      const toolName = tab.dataset.tool;
      
      // 移除所有活动状态
      document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tool-form').forEach(f => f.classList.remove('active'));
      
      // 设置当前tab为活动状态
      tab.classList.add('active');
      const targetForm = document.getElementById(`${toolName}-form`);
      
      if (targetForm) {
        targetForm.classList.add('active');
      }
      
      // 更新预览区域显示状态
      updatePreviewSectionVisibility(toolName);
    });
  });
});

// 选择输入文件
chooseInputFile.addEventListener('click', () => {
  ipcRenderer.send('open-file-dialog');
});

// 选择输出目录
chooseOutputDir.addEventListener('click', () => {
  ipcRenderer.send('open-directory-dialog');
});

// 检查压缩级别是否应该禁用
function updateCompressLevelState() {
  const isNone = vertexFormatSelect.value === 'none';
  compressLevelSelect.disabled = isNone;
  
  if (isNone) {
    compressLevelSelect.style.backgroundColor = '#f5f7fa';
    compressLevelSelect.style.cursor = 'not-allowed';
    compressLevelSelect.parentElement.style.opacity = '0.7';
  } else {
    compressLevelSelect.style.backgroundColor = '';
    compressLevelSelect.style.cursor = '';
    compressLevelSelect.parentElement.style.opacity = '';
  }
}

// 初始化时检查状态
updateCompressLevelState();

// 监听顶点压缩选择的变化
vertexFormatSelect.addEventListener('change', updateCompressLevelState);

// 检查坐标模式状态
function updateCoordModeState() {
  const isEpsgMode = coordModeSelect.value === 'epsg';
  
  if (isEpsgMode) {
    epsgGroup.style.display = 'block';
    // 禁用经纬度相关字段
    document.getElementById('latitude').disabled = true;
    document.getElementById('longitude').disabled = true;
    document.getElementById('height').disabled = true;
    
    // 设置样式
    ['latitude', 'longitude', 'height'].forEach(id => {
      const element = document.getElementById(id);
      element.style.backgroundColor = '#f5f7fa';
      element.style.cursor = 'not-allowed';
      element.parentElement.style.opacity = '0.7';
    });
  } else {
    epsgGroup.style.display = 'none';
    // 启用经纬度相关字段
    document.getElementById('latitude').disabled = false;
    document.getElementById('longitude').disabled = false;
    document.getElementById('height').disabled = false;
    
    // 恢复样式
    ['latitude', 'longitude', 'height'].forEach(id => {
      const element = document.getElementById(id);
      element.style.backgroundColor = '';
      element.style.cursor = '';
      element.parentElement.style.opacity = '';
    });
  }
}

// 初始化坐标模式状态
updateCoordModeState();

// 监听坐标模式选择的变化
coordModeSelect.addEventListener('change', updateCoordModeState);

// 预览功能相关函数
function updatePreviewSectionVisibility(toolName) {
  // 支持预览的工具
  const previewSupportedTools = ['model23dtiles', 'b3dm2gltf', 'simplifier'];
  
  if (previewSupportedTools.includes(toolName)) {
    previewSection.style.display = 'block';
  } else {
    previewSection.style.display = 'none';
    // 隐藏Cesium容器
    cesiumContainer.style.display = 'none';
    // 销毁当前viewer
    if (viewer) {
      viewer.destroy();
      viewer = null;
    }
  }
}

// 暂时不使用Cesium，预留给将来扩展
function initCesiumViewer() {
  // 预留给将来的3D预览功能
}

function enablePreviewButton(outputPath) {
  currentOutputPath = outputPath;
  previewButton.disabled = false;
  previewButton.style.opacity = '1';
}

function disablePreviewButton() {
  currentOutputPath = null;
  previewButton.disabled = true;
  previewButton.style.opacity = '0.6';
}

// 预览按钮点击事件
previewButton.addEventListener('click', () => {
  if (!currentOutputPath) {
    alert('没有可预览的输出文件');
    return;
  }
  
  const activeTab = document.querySelector('.tab-item.active').dataset.tool;
  
  switch (activeTab) {
    case 'model23dtiles':
      const tilesetPath = `${currentOutputPath}\\tileset.json`;
      output.textContent += `\n=== 预览信息 ===\n`;
      output.textContent += `3DTiles文件位置：${tilesetPath}\n`;
      output.textContent += `建议使用以下工具预览：\n`;
      output.textContent += `- Cesium Sandcastle (https://sandcastle.cesium.com/)\n`;
      output.textContent += `- 3D Tiles Inspector\n`;
      output.textContent += `- FME Data Inspector\n\n`;
      
      // 尝试打开文件夹
      ipcRenderer.send('open-folder', currentOutputPath);
      break;
      
    case 'b3dm2gltf':
    case 'simplifier':
      output.textContent += `\n=== 预览信息 ===\n`;
      output.textContent += `模型文件位置：${currentOutputPath}\n`;
      output.textContent += `建议使用以下工具预览：\n`;
      output.textContent += `- Windows 3D Viewer\n`;
      output.textContent += `- Blender\n`;
      output.textContent += `- Online GLTF Viewer (https://gltf-viewer.donmccurdy.com/)\n\n`;
      
      // 尝试打开文件夹
      const folderPath = require('path').dirname(currentOutputPath);
      ipcRenderer.send('open-folder', folderPath);
      break;
  }
});

// 表单提交
submitButton.addEventListener('click', () => {
  submitButton.disabled = true;
  submitButton.textContent = '执行中...';
  output.textContent = '';
  
  // 禁用预览按钮
  disablePreviewButton();

  // 获取表单数据
  const params = {
    inputPath: inputFile.value,
    outputDir: outputDir.value,
    textureFormat: document.getElementById('texture-format').value,
    vertexFormat: document.getElementById('vertex-format').value,
    tilingType: document.getElementById('tiling-type').value,
    ratio: parseFloat(document.getElementById('ratio').value),
    latitude: parseFloat(document.getElementById('latitude').value),
    longitude: parseFloat(document.getElementById('longitude').value),
    height: parseFloat(document.getElementById('height').value),
    compressLevel: document.getElementById('compress-level').value,
    translationX: parseFloat(document.getElementById('translation-x').value),
    translationY: parseFloat(document.getElementById('translation-y').value),
    translationZ: parseFloat(document.getElementById('translation-z').value),
    scaleX: parseFloat(document.getElementById('scale-x').value),
    scaleY: parseFloat(document.getElementById('scale-y').value),
    scaleZ: parseFloat(document.getElementById('scale-z').value),
    upAxis: document.getElementById('up-axis').value,
    maxTextureWidth: parseInt(document.getElementById('max-texture-width').value),
    maxTextureHeight: parseInt(document.getElementById('max-texture-height').value),
    maxTextureAtlasWidth: parseInt(document.getElementById('max-texture-atlas-width').value),
    maxTextureAtlasHeight: parseInt(document.getElementById('max-texture-atlas-height').value),
    coordMode: document.getElementById('coord-mode').value,
    epsg: document.getElementById('epsg').value ? parseInt(document.getElementById('epsg').value) : null,
    maxTriangleCount: parseInt(document.getElementById('max-triangle-count').value),
    maxDrawcallCount: parseInt(document.getElementById('max-drawcall-count').value),
    recomputeNormal: document.getElementById('recompute-normal').checked,
    unlit: document.getElementById('unlit').checked
  };

  // 如果压缩级别被禁用，设置默认值
  if (compressLevelSelect.disabled) {
    params.compressLevel = 'none';
  }

  const toolName = document.querySelector('.tab-item.active').dataset.tool;
  // 发送参数到主进程
  ipcRenderer.send(`run-${toolName}`, params);
});

// 监听输出日志
ipcRenderer.on('tool-output', (event, data) => {
  output.textContent += data + '\n';
  output.scrollTop = output.scrollHeight;
});

// 添加折叠功能
document.querySelectorAll('.section-header').forEach(header => {
  header.addEventListener('click', () => {
    const content = header.nextElementSibling;
    const isCollapsed = header.classList.toggle('collapsed');
    content.classList.toggle('collapsed', isCollapsed);

    const sectionId = header.textContent.trim();
    localStorage.setItem(`section_${sectionId}`, isCollapsed ? 'collapsed' : 'expanded');
  });

  // 恢复之前的折叠状态
  const sectionId = header.textContent.trim();
  const isCollapsed = localStorage.getItem(`section_${sectionId}`) === 'collapsed';
  if (isCollapsed) {
    header.classList.add('collapsed');
    header.nextElementSibling.classList.add('collapsed');
  }
});

function updateUpAxisState() {
  const fileName = inputFile.value.toLowerCase();
  const isFbx = fileName.endsWith('.fbx');
  
  upAxisSelect.disabled = isFbx;
  
  if (isFbx) {
    upAxisSelect.style.backgroundColor = '#f5f7fa';
    upAxisSelect.style.cursor = 'not-allowed';
    upAxisSelect.parentElement.style.opacity = '0.7';
    upAxisSelect.parentElement.querySelector('.tooltip').textContent = 'FBX 格式文件不支持修改向上轴';
  } else {
    upAxisSelect.style.backgroundColor = '';
    upAxisSelect.style.cursor = '';
    upAxisSelect.parentElement.style.opacity = '';
    upAxisSelect.parentElement.querySelector('.tooltip').textContent = '选择向上轴，可以是X、Y或Z';
  }
}

// 初始化时检查状态
updateUpAxisState();

// 为新添加的分组恢复折叠状态
document.addEventListener('DOMContentLoaded', function() {
  // 确保所有新添加的分组都能正确恢复折叠状态
  document.querySelectorAll('.section-header').forEach(header => {
    const sectionId = header.textContent.trim();
    const isCollapsed = localStorage.getItem(`section_${sectionId}`) === 'collapsed';
    if (isCollapsed) {
      header.classList.add('collapsed');
      header.nextElementSibling.classList.add('collapsed');
    }
  });
});

// 将所有新工具的事件处理也放在DOM加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
  // B3DM2GLTF工具事件处理
  const b3dmInputFile = document.getElementById('b3dm-input-file');
  const chooseB3dmInputFile = document.getElementById('choose-b3dm-input-file');
  const gltfOutputFile = document.getElementById('gltf-output-file');
  const chooseGltfOutputFile = document.getElementById('choose-gltf-output-file');
  const b3dm2gltfExecuteButton = document.getElementById('b3dm2gltf-execute-button');

  if (chooseB3dmInputFile) {
    chooseB3dmInputFile.addEventListener('click', () => {
      ipcRenderer.send('open-file-dialog');
    });
  }

  if (chooseGltfOutputFile) {
    chooseGltfOutputFile.addEventListener('click', () => {
      ipcRenderer.send('save-file-dialog', { 
        filters: [
          { name: 'GLTF Files', extensions: ['gltf'] },
          { name: 'GLB Files', extensions: ['glb'] }
        ]
      });
    });
  }

  if (b3dm2gltfExecuteButton) {
    b3dm2gltfExecuteButton.addEventListener('click', () => {
      b3dm2gltfExecuteButton.disabled = true;
      b3dm2gltfExecuteButton.textContent = '执行中...';
      output.textContent = '';
      
      // 禁用预览按钮
      disablePreviewButton();

      const params = {
        inputPath: b3dmInputFile.value,
        outputPath: gltfOutputFile.value
      };

      ipcRenderer.send('run-b3dm2gltf', params);
    });
  }

  // Simplifier工具事件处理
  const simplifierInputFile = document.getElementById('simplifier-input-file');
  const chooseSimplifierInputFile = document.getElementById('choose-simplifier-input-file');
  const simplifierOutputFile = document.getElementById('simplifier-output-file');
  const chooseSimplifierOutputFile = document.getElementById('choose-simplifier-output-file');
  const simplifierExecuteButton = document.getElementById('simplifier-execute-button');

  if (chooseSimplifierInputFile) {
    chooseSimplifierInputFile.addEventListener('click', () => {
      ipcRenderer.send('open-file-dialog');
    });
  }

  if (chooseSimplifierOutputFile) {
    chooseSimplifierOutputFile.addEventListener('click', () => {
      ipcRenderer.send('save-file-dialog', { 
        filters: [
          { name: '3D Models', extensions: ['fbx', 'obj', 'gltf', 'glb'] }
        ]
      });
    });
  }

  if (simplifierExecuteButton) {
    simplifierExecuteButton.addEventListener('click', () => {
      simplifierExecuteButton.disabled = true;
      simplifierExecuteButton.textContent = '执行中...';
      output.textContent = '';
      
      // 禁用预览按钮
      disablePreviewButton();

      const params = {
        inputPath: simplifierInputFile.value,
        outputPath: simplifierOutputFile.value,
        ratio: parseFloat(document.getElementById('simplifier-ratio').value),
        aggressive: document.getElementById('aggressive-mode').checked
      };

      ipcRenderer.send('run-simplifier', params);
    });
  }

  // TexturePacker工具事件处理
  const texturepackerInput = document.getElementById('texturepacker-input');
  const chooseTexturepackerInput = document.getElementById('choose-texturepacker-input');
  const texturepackerOutput = document.getElementById('texturepacker-output');
  const chooseTexturepackerOutput = document.getElementById('choose-texturepacker-output');
  const texturepackerExecuteButton = document.getElementById('texturepacker-execute-button');

  if (chooseTexturepackerInput) {
    chooseTexturepackerInput.addEventListener('click', () => {
      ipcRenderer.send('open-directory-dialog');
    });
  }

  if (chooseTexturepackerOutput) {
    chooseTexturepackerOutput.addEventListener('click', () => {
      ipcRenderer.send('save-file-dialog', { 
        filters: [
          { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg'] }
        ]
      });
    });
  }

  if (texturepackerExecuteButton) {
    texturepackerExecuteButton.addEventListener('click', () => {
      texturepackerExecuteButton.disabled = true;
      texturepackerExecuteButton.textContent = '执行中...';
      output.textContent = '';

      const params = {
        inputPath: texturepackerInput.value,
        outputPath: texturepackerOutput.value,
        width: parseInt(document.getElementById('atlas-width').value),
        height: parseInt(document.getElementById('atlas-height').value)
      };

      ipcRenderer.send('run-texturepacker', params);
    });
  }
});

// 监听文件选择结果 - 根据当前激活的tab更新对应的输入框
ipcRenderer.on('selected-file', (event, path) => {
  const activeTab = document.querySelector('.tab-item.active').dataset.tool;
  
  switch (activeTab) {
    case 'model23dtiles':
      inputFile.value = path;
      updateUpAxisState();
      break;
    case 'b3dm2gltf':
      document.getElementById('b3dm-input-file').value = path;
      break;
    case 'simplifier':
      document.getElementById('simplifier-input-file').value = path;
      break;
    default:
      inputFile.value = path;
      updateUpAxisState();
      break;
  }
});

// 监听目录选择结果
ipcRenderer.on('selected-directory', (event, path) => {
  const activeTab = document.querySelector('.tab-item.active').dataset.tool;
  
  switch (activeTab) {
    case 'model23dtiles':
      outputDir.value = path;
      break;
    case 'texturepacker':
      document.getElementById('texturepacker-input').value = path;
      break;
    default:
      outputDir.value = path;
      break;
  }
});

// 监听保存文件对话框结果
ipcRenderer.on('selected-save-file', (event, path) => {
  const activeTab = document.querySelector('.tab-item.active').dataset.tool;
  
  switch (activeTab) {
    case 'b3dm2gltf':
      document.getElementById('gltf-output-file').value = path;
      break;
    case 'simplifier':
      document.getElementById('simplifier-output-file').value = path;
      break;
    case 'texturepacker':
      document.getElementById('texturepacker-output').value = path;
      break;
  }
});

// 监听工具执行结果
ipcRenderer.on('tool-close', (event, code) => {
  output.textContent += `进程退出，退出码: ${code}\n`;
  output.scrollTop = output.scrollHeight;
  
  // 重置所有执行按钮状态
  const executeButtons = [
    'execute-button',
    'b3dm2gltf-execute-button', 
    'simplifier-execute-button',
    'texturepacker-execute-button'
  ];
  
  executeButtons.forEach(buttonId => {
    const button = document.getElementById(buttonId);
    if (button) {
      button.disabled = false;
      button.textContent = '执行';
    }
  });
  
  // 如果执行成功，启用预览按钮
  if (code === 0) {
    const activeTab = document.querySelector('.tab-item.active').dataset.tool;
    let outputPath = null;
    
    switch (activeTab) {
      case 'model23dtiles':
        outputPath = document.getElementById('output-dir').value;
        break;
      case 'b3dm2gltf':
        outputPath = document.getElementById('gltf-output-file').value;
        break;
      case 'simplifier':
        outputPath = document.getElementById('simplifier-output-file').value;
        break;
    }
    
    if (outputPath) {
      enablePreviewButton(outputPath);
    }
  }
});

ipcRenderer.on('tool-error', (event, data) => {
  output.textContent += `错误: ${data}\n`;
  output.scrollTop = output.scrollHeight;
  
  // 重置所有执行按钮状态
  const executeButtons = [
    'execute-button',
    'b3dm2gltf-execute-button', 
    'simplifier-execute-button',
    'texturepacker-execute-button'
  ];
  
  executeButtons.forEach(buttonId => {
    const button = document.getElementById(buttonId);
    if (button) {
      button.disabled = false;
      button.textContent = '执行';
    }
  });
});