const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// 미들웨어
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));

// 데이터베이스 초기화
const dbPath = path.join(__dirname, 'data', 'posts.db');
const dataDir = path.join(__dirname, 'data');

// data 디렉토리 생성
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

console.log('데이터베이스 연결 성공:', dbPath);

// 데이터베이스 테이블 생성
function initializeDatabase() {
    // 게시글 테이블
    db.exec(`
        CREATE TABLE IF NOT EXISTS posts (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            imageData LONGTEXT NOT NULL,
            vesselName TEXT NOT NULL,
            vesselNumber TEXT,
            workDateTime TEXT,
            authorId TEXT,
            timestamp INTEGER NOT NULL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    // 기존 테이블에 authorId 컬럼이 없으면 추가
    try {
        db.exec(`ALTER TABLE posts ADD COLUMN authorId TEXT`);
    } catch (e) {
        // 컬럼이 이미 있으면 무시
    }

    // 댓글 테이블
    db.exec(`
        CREATE TABLE IF NOT EXISTS comments (
            id TEXT PRIMARY KEY,
            postId TEXT NOT NULL,
            content TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE
        )
    `);

    console.log('데이터베이스 테이블 초기화 완료');
}

initializeDatabase();

// API 엔드포인트

// 1. 모든 게시글 조회
app.get('/api/posts', (req, res) => {
    try {
        const stmt = db.prepare(`
            SELECT p.*, COUNT(c.id) as commentCount
            FROM posts p
            LEFT JOIN comments c ON p.id = c.postId
            GROUP BY p.id
            ORDER BY p.timestamp DESC
        `);
        const rows = stmt.all();
        res.json(rows || []);
    } catch (err) {
        console.error('게시글 조회 오류:', err);
        res.status(500).json({ error: '게시글 조회 실패' });
    }
});

// 2. 특정 게시글 조회
app.get('/api/posts/:id', (req, res) => {
    try {
        const { id } = req.params;
        
        const postStmt = db.prepare('SELECT * FROM posts WHERE id = ?');
        const post = postStmt.get(id);
        
        if (!post) {
            return res.status(404).json({ error: '게시글을 찾을 수 없습니다' });
        }
        
        const commentStmt = db.prepare('SELECT * FROM comments WHERE postId = ? ORDER BY timestamp DESC');
        const comments = commentStmt.all(id);
        
        res.json({
            ...post,
            comments: comments || []
        });
    } catch (err) {
        console.error('게시글 조회 오류:', err);
        res.status(500).json({ error: '게시글 조회 실패' });
    }
});

// 3. 게시글 작성
app.post('/api/posts', (req, res) => {
    try {
        const { id, title, description, imageData, vesselName, vesselNumber, workDateTime, authorId, timestamp } = req.body;
        
        if (!id || !title || !imageData || !vesselName || !timestamp) {
            return res.status(400).json({ error: '필수 필드가 없습니다' });
        }
        
        const stmt = db.prepare(
            `INSERT INTO posts (id, title, description, imageData, vesselName, vesselNumber, workDateTime, authorId, timestamp)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        
        stmt.run(id, title, description || '', imageData, vesselName, vesselNumber || '', workDateTime || '', authorId || 'anonymous', timestamp);
        res.status(201).json({ id, message: '게시글이 작성되었습니다' });
    } catch (err) {
        console.error('게시글 작성 오류:', err);
        res.status(500).json({ error: '게시글 작성 실패' });
    }
});

// 4. 게시글 수정
app.put('/api/posts/:id', (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, imageData, vesselName, vesselNumber, workDateTime } = req.body;
        
        const stmt = db.prepare(
            `UPDATE posts 
             SET title = ?, description = ?, imageData = ?, vesselName = ?, vesselNumber = ?, workDateTime = ?, updatedAt = CURRENT_TIMESTAMP
             WHERE id = ?`
        );
        
        const result = stmt.run(title, description || '', imageData, vesselName, vesselNumber || '', workDateTime || '', id);
        
        if (result.changes === 0) {
            return res.status(404).json({ error: '게시글을 찾을 수 없습니다' });
        }
        
        res.json({ message: '게시글이 수정되었습니다' });
    } catch (err) {
        console.error('게시글 수정 오류:', err);
        res.status(500).json({ error: '게시글 수정 실패' });
    }
});

// 5. 게시글 삭제 (작성자만 가능)
app.delete('/api/posts/:id', (req, res) => {
    try {
        const { id } = req.params;
        const { authorId, isAdmin, adminPassword } = req.body;
        
        // 게시글 작성자 확인
        const getStmt = db.prepare('SELECT authorId FROM posts WHERE id = ?');
        const post = getStmt.get(id);
        
        if (!post) {
            return res.status(404).json({ error: '게시글을 찾을 수 없습니다' });
        }
        
        // 관리자 권한 확인
        const ADMIN_PASSWORD = 'admin123';
        const isValidAdmin = isAdmin && adminPassword === ADMIN_PASSWORD;
        
        // 작성자 또는 관리자만 삭제 가능
        if (post.authorId !== authorId && !isValidAdmin) {
            return res.status(403).json({ error: '삭제 권한이 없습니다. 작성자 또는 관리자만 삭제할 수 있습니다.' });
        }
        
        const stmt = db.prepare('DELETE FROM posts WHERE id = ?');
        const result = stmt.run(id);
        
        res.json({ message: '게시글이 삭제되었습니다' });
    } catch (err) {
        console.error('게시글 삭제 오류:', err);
        res.status(500).json({ error: '게시글 삭제 실패' });
    }
});

// 6. 댓글 추가
app.post('/api/posts/:id/comments', (req, res) => {
    try {
        const { id } = req.params;
        const { commentId, content, timestamp } = req.body;
        
        if (!commentId || !content || !timestamp) {
            return res.status(400).json({ error: '필수 필드가 없습니다' });
        }
        
        const stmt = db.prepare(
            `INSERT INTO comments (id, postId, content, timestamp)
             VALUES (?, ?, ?, ?)`
        );
        
        stmt.run(commentId, id, content, timestamp);
        res.status(201).json({ commentId, message: '댓글이 추가되었습니다' });
    } catch (err) {
        console.error('댓글 추가 오류:', err);
        res.status(500).json({ error: '댓글 추가 실패' });
    }
});

// 7. 댓글 조회
app.get('/api/posts/:id/comments', (req, res) => {
    try {
        const { id } = req.params;
        
        const stmt = db.prepare('SELECT * FROM comments WHERE postId = ? ORDER BY timestamp DESC');
        const comments = stmt.all(id);
        
        res.json(comments || []);
    } catch (err) {
        console.error('댓글 조회 오류:', err);
        res.status(500).json({ error: '댓글 조회 실패' });
    }
});

// 정적 파일 제공
app.use(express.static(__dirname));

// 기본 라우트
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'web-app-db.html'));
});

// 서버 시작
app.listen(PORT, () => {
    console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다`);
    console.log(`웹 앱: http://localhost:${PORT}/web-app-db.html`);
});

// 종료 시 데이터베이스 연결 종료
process.on('SIGINT', () => {
    db.close();
    console.log('데이터베이스 연결이 종료되었습니다');
    process.exit(0);
});
