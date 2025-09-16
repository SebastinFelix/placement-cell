const express = require('express');
const bodyParser = require('body-parser');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const mkdirp = require('mkdirp');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data and uploads directories exist
mkdirp.sync(path.join(__dirname, 'data'));
mkdirp.sync(path.join(__dirname, 'uploads'));

// Storage for multer (save files to /uploads)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random()*1e9);
    cb(null, unique + '-' + file.originalname.replace(/\s+/g, '_'));
  }
});
const upload = multer({ storage });

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve frontend static files from /public
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const STUDENTS_FILE = path.join(__dirname, 'data', 'students.json');
const OFFERS_FILE = path.join(__dirname, 'data', 'offers.json');

function readJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath);
    return JSON.parse(raw || '[]');
  } catch (e) {
    console.error('readJson error', e);
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

/* API */

// GET students
app.get('/api/students', (req, res) => {
  const list = readJson(STUDENTS_FILE);
  res.json(list);
});

// POST student
app.post('/api/students', (req, res) => {
  const { name, registerNumber, marks10, marks12, semesterResults, consolidatedAggregate } = req.body;
  if (!name || !registerNumber) return res.status(400).json({ error: 'name and registerNumber required' });

  const students = readJson(STUDENTS_FILE);
  const newStudent = {
    id: Date.now(),
    name, registerNumber, marks10, marks12, semesterResults, consolidatedAggregate
  };
  students.unshift(newStudent);
  writeJson(STUDENTS_FILE, students);
  res.json({ success: true, student: newStudent });
});

// GET offers
app.get('/api/offers', (req, res) => {
  const list = readJson(OFFERS_FILE);
  res.json(list);
});

// POST offer (with optional file upload)
app.post('/api/offers', upload.single('offerLetter'), (req, res) => {
  const { studentName, registerNumber, company, dateOfOffer, roles } = req.body;
  if (!studentName || !registerNumber || !company) return res.status(400).json({ error: 'studentName, registerNumber and company required' });

  const offers = readJson(OFFERS_FILE);
  const file = req.file ? {
    originalName: req.file.originalname,
    savedName: req.file.filename,
    url: '/uploads/' + req.file.filename
  } : null;

  const newOffer = {
    id: Date.now(),
    studentName, registerNumber, company, dateOfOffer, roles: roles || '', file
  };
  offers.unshift(newOffer);
  writeJson(OFFERS_FILE, offers);
  res.json({ success: true, offer: newOffer });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// fallback to index.html for client-side routing (if any)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return res.status(404).json({error: 'Not found'});
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
