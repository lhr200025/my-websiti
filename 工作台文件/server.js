const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 数据文件路径
const DATA_FILE = path.join(__dirname, 'data.json');
// HTML 文件路径
const HTML_FILE = path.join(__dirname, '工作看板.html');

// ===== 数据读写 =====

function defaultData() {
  return { supervises: [], plans: [], nextId: 1, sys: { warnDays: 3 } };
}

function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const def = defaultData();
      fs.writeFileSync(DATA_FILE, JSON.stringify(def, null, 2), 'utf8');
      return def;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const d = JSON.parse(raw);
    d.supervises ||= [];
    d.plans ||= [];
    d.nextId ||= 1;
    d.sys ||= { warnDays: 3 };
    return d;
  } catch (e) {
    console.error('读取数据失败:', e.message);
    return defaultData();
  }
}

function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('写入数据失败:', e.message);
    return false;
  }
}

// ===== 中间件 =====

app.use(express.json({ limit: '10mb' }));

// CORS - 允许局域网/跨域访问
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ===== API 路由 =====

// 获取数据
app.get('/api/data', (req, res) => {
  res.json(readData());
});

// 保存数据
app.post('/api/data', (req, res) => {
  const newData = req.body;
  if (!newData || !newData.supervises) {
    return res.status(400).json({ error: '数据格式错误' });
  }
  if (writeData(newData)) {
    res.json({ ok: true });
  } else {
    res.status(500).json({ error: '写入失败' });
  }
});

// ===== 提供前端页面 =====

app.get('/', (req, res) => {
  try {
    if (!fs.existsSync(HTML_FILE)) {
      return res.status(500).send('错误：找不到 HTML 文件');
    }
    let html = fs.readFileSync(HTML_FILE, 'utf8');
    const data = readData();
    // 数据注入
    html = html.replace(
      'window.__INITIAL_DATA__ = null;',
      'window.__INITIAL_DATA__ = ' + JSON.stringify(data) + ';'
    );
    res.send(html);
  } catch (e) {
    res.status(500).send('服务器错误: ' + e.message);
  }
});

// ===== 启动 =====

app.listen(PORT, '0.0.0.0', () => {
  console.log('工作看板服务已启动');
  console.log('访问地址: http://localhost:' + PORT);
  console.log('数据文件: ' + DATA_FILE);
});
