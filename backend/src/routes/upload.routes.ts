import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()

// Pastikan folder uploads ada
const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Konfigurasi multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    // Format: timestamp-username-originalname
    const username = req.body.username || 'unknown'
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    const name = path.basename(file.originalname, ext)
    const filename = `${timestamp}-${username}-${name}${ext}`
    cb(null, filename)
  },
})

// Filter file types
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allow images, PDFs, and common document types
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
  const mimetype = allowedTypes.test(file.mimetype)

  if (extname && mimetype) {
    cb(null, true)
  } else {
    cb(new Error('File type tidak didukung. Hanya gambar, PDF, dan dokumen yang diizinkan.'))
  }
}

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter,
})

// Upload endpoint
router.post('/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada file yang diupload' })
    }

    const username = req.body.username || 'unknown'
    const reason = req.body.reason || ''

    console.log(`📤 File uploaded: ${req.file.filename} by ${username}`)

    res.json({
      success: true,
      message: 'File berhasil diupload',
      file: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        path: req.file.path,
      },
      username,
      reason,
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    res.status(500).json({ error: error.message || 'Gagal upload file' })
  }
})

// Get uploaded files (untuk admin)
router.get('/files', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir)
    const fileList = files.map((file) => {
      const filePath = path.join(uploadsDir, file)
      const stats = fs.statSync(filePath)
      return {
        filename: file,
        size: stats.size,
        uploadedAt: stats.birthtime,
      }
    })

    res.json({ files: fileList })
  } catch (error: any) {
    console.error('Error listing files:', error)
    res.status(500).json({ error: 'Gagal mengambil daftar file' })
  }
})

export default router





