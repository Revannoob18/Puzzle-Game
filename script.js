// ==================== GAME STATE MANAGEMENT ====================
const GameState = {
    currentMode: null,
    currentLevel: 1,
    currentDifficulty: 'easy',
    score: 0,
    moves: 0,
    timer: 0,
    timerInterval: null,
    soundEnabled: true,
    musicEnabled: false,
    theme: 'default',
    userImage: null,
    gameData: {
        sliding: [],
        jigsaw: [],
        memory: [],
        logic: []
    }
};

// ==================== AUDIO MANAGEMENT ====================
const Audio = {
    bgMusic: document.getElementById('bgMusic'),
    clickSound: document.getElementById('clickSound'),
    successSound: document.getElementById('successSound'),
    moveSound: document.getElementById('moveSound'),
    
    playSound(sound) {
        if (GameState.soundEnabled && sound && sound.src) {
            sound.currentTime = 0;
            sound.play().catch(e => {});
        }
    },
    
    toggleMusic() {
        if (GameState.musicEnabled && this.bgMusic.src) {
            this.bgMusic.play().catch(e => {});
        } else {
            this.bgMusic.pause();
        }
    }
};

// ==================== LOCAL STORAGE ====================
const Storage = {
    save() {
        const data = {
            gameData: GameState.gameData,
            theme: GameState.theme,
            soundEnabled: GameState.soundEnabled,
            musicEnabled: GameState.musicEnabled,
            currentLevel: GameState.currentLevel
        };
        localStorage.setItem('puzzleManiaData', JSON.stringify(data));
    },
    
    load() {
        const data = localStorage.getItem('puzzleManiaData');
        if (data) {
            const parsed = JSON.parse(data);
            GameState.gameData = parsed.gameData || GameState.gameData;
            GameState.theme = parsed.theme || 'default';
            GameState.soundEnabled = parsed.soundEnabled !== false;
            GameState.musicEnabled = parsed.musicEnabled || false;
            GameState.currentLevel = parsed.currentLevel || 1;
            
            // Apply theme
            document.body.setAttribute('data-theme', GameState.theme);
            
            // Update UI
            updateSoundButton();
            updateMusicButton();
        }
    },
    
    addScore(mode, score, moves, time, difficulty) {
        if (!GameState.gameData[mode]) {
            GameState.gameData[mode] = [];
        }
        
        GameState.gameData[mode].push({
            score,
            moves,
            time,
            difficulty,
            date: new Date().toISOString()
        });
        
        // Keep only top 10 scores
        GameState.gameData[mode].sort((a, b) => b.score - a.score);
        GameState.gameData[mode] = GameState.gameData[mode].slice(0, 10);
        
        this.save();
    }
};

// ==================== SCREEN MANAGEMENT ====================
const ScreenManager = {
    show(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
        Audio.playSound(Audio.clickSound);
    }
};

// ==================== TIMER ====================
const Timer = {
    start() {
        GameState.timer = 0;
        this.update();
        GameState.timerInterval = setInterval(() => {
            GameState.timer++;
            this.update();
        }, 1000);
    },
    
    stop() {
        if (GameState.timerInterval) {
            clearInterval(GameState.timerInterval);
            GameState.timerInterval = null;
        }
    },
    
    update() {
        const minutes = Math.floor(GameState.timer / 60);
        const seconds = GameState.timer % 60;
        document.getElementById('timerDisplay').textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },
    
    getFormatted() {
        const minutes = Math.floor(GameState.timer / 60);
        const seconds = GameState.timer % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
};

// ==================== SLIDING PUZZLE ====================
const SlidingPuzzle = {
    grid: [],
    size: 3,
    emptyPos: { row: 0, col: 0 },
    
    init(difficulty) {
        const sizes = { easy: 3, medium: 4, hard: 5, expert: 6 };
        this.size = sizes[difficulty] || 3;
        this.createGrid();
        this.shuffle();
        this.render();
    },
    
    createGrid() {
        this.grid = [];
        let num = 1;
        for (let i = 0; i < this.size; i++) {
            this.grid[i] = [];
            for (let j = 0; j < this.size; j++) {
                this.grid[i][j] = num++;
            }
        }
        this.grid[this.size - 1][this.size - 1] = 0;
        this.emptyPos = { row: this.size - 1, col: this.size - 1 };
    },
    
    shuffle() {
        for (let i = 0; i < this.size * this.size * 50; i++) {
            const moves = this.getValidMoves();
            const move = moves[Math.floor(Math.random() * moves.length)];
            this.moveTile(move.row, move.col, true);
        }
    },
    
    getValidMoves() {
        const moves = [];
        const { row, col } = this.emptyPos;
        
        if (row > 0) moves.push({ row: row - 1, col });
        if (row < this.size - 1) moves.push({ row: row + 1, col });
        if (col > 0) moves.push({ row, col: col - 1 });
        if (col < this.size - 1) moves.push({ row, col: col + 1 });
        
        return moves;
    },
    
    moveTile(row, col, silent = false) {
        const { row: emptyRow, col: emptyCol } = this.emptyPos;
        
        if (Math.abs(row - emptyRow) + Math.abs(col - emptyCol) === 1) {
            this.grid[emptyRow][emptyCol] = this.grid[row][col];
            this.grid[row][col] = 0;
            this.emptyPos = { row, col };
            
            if (!silent) {
                GameState.moves++;
                document.getElementById('movesDisplay').textContent = GameState.moves;
                Audio.playSound(Audio.moveSound);
                this.render();
                
                if (this.checkWin()) {
                    this.win();
                }
            }
            
            return true;
        }
        return false;
    },
    
    checkWin() {
        let num = 1;
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (i === this.size - 1 && j === this.size - 1) {
                    return this.grid[i][j] === 0;
                }
                if (this.grid[i][j] !== num++) {
                    return false;
                }
            }
        }
        return true;
    },
    
    render() {
        const container = document.getElementById('gameContainer');
        const isMobile = window.innerWidth <= 480;
        const isTablet = window.innerWidth <= 768;
        const maxSize = isMobile ? Math.min(350, window.innerWidth - 50) : 
                       isTablet ? Math.min(450, window.innerWidth - 80) : 
                       Math.min(500, window.innerWidth - 120);
        const gap = isMobile ? 6 : isTablet ? 8 : 10;
        const padding = isMobile ? 12 : isTablet ? 16 : 20;
        const tileSize = (maxSize - (this.size - 1) * gap - padding * 2) / this.size;
        
        container.innerHTML = `
            <div class="puzzle-grid" style="
                grid-template-columns: repeat(${this.size}, ${tileSize}px);
                width: ${maxSize}px;
                gap: ${gap}px;
                padding: ${padding}px;
            ">
                ${this.grid.map((row, i) => 
                    row.map((val, j) => `
                        <button class="puzzle-tile ${val === 0 ? 'empty' : ''}" 
                                onclick="SlidingPuzzle.moveTile(${i}, ${j})"
                                style="width: ${tileSize}px; height: ${tileSize}px; font-size: ${tileSize * 0.4}px;">
                            ${val !== 0 ? val : ''}
                        </button>
                    `).join('')
                ).join('')}
            </div>
        `;
    },
    
    win() {
        Timer.stop();
        const timeBonus = Math.max(0, 1000 - GameState.timer * 2);
        const moveBonus = Math.max(0, 500 - GameState.moves * 5);
        const finalScore = GameState.score + timeBonus + moveBonus + 1000;
        
        Storage.addScore('sliding', finalScore, GameState.moves, GameState.timer, GameState.currentDifficulty);
        showVictoryModal(finalScore);
        Audio.playSound(Audio.successSound);
    }
};

// ==================== JIGSAW PUZZLE ====================
const JigsawPuzzle = {
    grid: [],
    size: 3,
    pieces: [],
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=800&fit=crop',
    
    init(difficulty) {
        const sizes = { easy: 3, medium: 4, hard: 5, expert: 6 };
        this.size = sizes[difficulty] || 3;
        
        if (GameState.userImage) {
            this.imageUrl = GameState.userImage;
        }
        
        this.createPieces();
        this.render();
    },
    
    createPieces() {
        this.pieces = [];
        for (let i = 0; i < this.size * this.size; i++) {
            this.pieces.push({
                id: i,
                currentPos: i,
                correctPos: i,
                isCorrect: false
            });
        }
        this.shuffle();
    },
    
    shuffle() {
        for (let i = this.pieces.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.pieces[i].currentPos, this.pieces[j].currentPos] = 
            [this.pieces[j].currentPos, this.pieces[i].currentPos];
        }
    },
    
    swapPieces(index1, index2) {
        const piece1 = this.pieces.find(p => p.currentPos === index1);
        const piece2 = this.pieces.find(p => p.currentPos === index2);
        
        if (piece1 && piece2) {
            [piece1.currentPos, piece2.currentPos] = [piece2.currentPos, piece1.currentPos];
            
            GameState.moves++;
            document.getElementById('movesDisplay').textContent = GameState.moves;
            Audio.playSound(Audio.moveSound);
            
            this.checkPieces();
            this.render();
            
            if (this.checkWin()) {
                this.win();
            }
        }
    },
    
    checkPieces() {
        this.pieces.forEach(piece => {
            piece.isCorrect = piece.currentPos === piece.correctPos;
        });
    },
    
    checkWin() {
        return this.pieces.every(piece => piece.isCorrect);
    },
    
    render() {
        const container = document.getElementById('gameContainer');
        const isMobile = window.innerWidth <= 480;
        const isTablet = window.innerWidth <= 768;
        const maxSize = isMobile ? Math.min(350, window.innerWidth - 50) : 
                       isTablet ? Math.min(450, window.innerWidth - 80) : 
                       Math.min(600, window.innerWidth - 100);
        const pieceSize = maxSize / this.size;
        
        const sortedPieces = [...this.pieces].sort((a, b) => a.currentPos - b.currentPos);
        
        container.innerHTML = `
            <div class="jigsaw-grid" style="
                grid-template-columns: repeat(${this.size}, ${pieceSize}px);
                width: ${maxSize}px;
            ">
                ${sortedPieces.map(piece => {
                    const row = Math.floor(piece.id / this.size);
                    const col = piece.id % this.size;
                    return `
                        <div class="jigsaw-piece ${piece.isCorrect ? 'correct' : ''}" 
                             draggable="true"
                             data-pos="${piece.currentPos}"
                             ondragstart="JigsawPuzzle.dragStart(event)"
                             ondrop="JigsawPuzzle.drop(event)"
                             ondragover="JigsawPuzzle.dragOver(event)"
                             style="
                                width: ${pieceSize}px;
                                height: ${pieceSize}px;
                                background-image: url('${this.imageUrl}');
                                background-size: ${maxSize}px ${maxSize}px;
                                background-position: ${-col * pieceSize}px ${-row * pieceSize}px;
                             ">
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },
    
    dragStart(e) {
        e.dataTransfer.setData('text/plain', e.target.dataset.pos);
        e.target.classList.add('dragging');
    },
    
    dragOver(e) {
        e.preventDefault();
    },
    
    drop(e) {
        e.preventDefault();
        const fromPos = parseInt(e.dataTransfer.getData('text/plain'));
        const toPos = parseInt(e.target.dataset.pos);
        
        document.querySelector('.dragging')?.classList.remove('dragging');
        
        if (fromPos !== toPos) {
            this.swapPieces(fromPos, toPos);
        }
    },
    
    win() {
        Timer.stop();
        const timeBonus = Math.max(0, 1000 - GameState.timer * 2);
        const moveBonus = Math.max(0, 500 - GameState.moves * 5);
        const finalScore = GameState.score + timeBonus + moveBonus + 1000;
        
        Storage.addScore('jigsaw', finalScore, GameState.moves, GameState.timer, GameState.currentDifficulty);
        showVictoryModal(finalScore);
        Audio.playSound(Audio.successSound);
    }
};

// ==================== MEMORY MATCH ====================
const MemoryMatch = {
    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    canFlip: true,
    icons: ['🎮', '🎨', '🎭', '🎪', '🎯', '🎲', '🎸', '🎹', '🎺', '🎻', '🎬', '🎤', '🏀', '⚽', '🏈', '⚾'],
    
    init(difficulty) {
        const pairs = { easy: 6, medium: 8, hard: 10, expert: 12 };
        const numPairs = pairs[difficulty] || 6;
        this.createCards(numPairs);
        this.render();
    },
    
    createCards(numPairs) {
        const selectedIcons = this.icons.slice(0, numPairs);
        this.cards = [...selectedIcons, ...selectedIcons].map((icon, index) => ({
            id: index,
            icon,
            isFlipped: false,
            isMatched: false
        }));
        
        // Shuffle
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
        
        this.matchedPairs = 0;
        this.flippedCards = [];
    },
    
    flipCard(id) {
        if (!this.canFlip) return;
        
        const card = this.cards.find(c => c.id === id);
        if (!card || card.isFlipped || card.isMatched) return;
        
        card.isFlipped = true;
        this.flippedCards.push(card);
        Audio.playSound(Audio.moveSound);
        
        this.render();
        
        if (this.flippedCards.length === 2) {
            this.canFlip = false;
            GameState.moves++;
            document.getElementById('movesDisplay').textContent = GameState.moves;
            
            setTimeout(() => this.checkMatch(), 800);
        }
    },
    
    checkMatch() {
        const [card1, card2] = this.flippedCards;
        
        if (card1.icon === card2.icon) {
            card1.isMatched = true;
            card2.isMatched = true;
            this.matchedPairs++;
            Audio.playSound(Audio.successSound);
            
            if (this.matchedPairs === this.cards.length / 2) {
                this.win();
            }
        } else {
            card1.isFlipped = false;
            card2.isFlipped = false;
        }
        
        this.flippedCards = [];
        this.canFlip = true;
        this.render();
    },
    
    render() {
        const container = document.getElementById('gameContainer');
        const isMobile = window.innerWidth <= 480;
        const isTablet = window.innerWidth <= 768;
        const cols = Math.ceil(Math.sqrt(this.cards.length));
        const maxWidth = isMobile ? Math.min(350, window.innerWidth - 50) : 
                        isTablet ? Math.min(450, window.innerWidth - 80) : 
                        Math.min(600, window.innerWidth - 100);
        const cardWidth = (maxWidth / cols) - (isMobile ? 12 : isTablet ? 16 : 20);
        
        container.innerHTML = `
            <div class="memory-grid" style="
                grid-template-columns: repeat(${cols}, ${cardWidth}px);
                max-width: ${maxWidth}px;
            ">
                ${this.cards.map(card => `
                    <div class="memory-card ${card.isFlipped || card.isMatched ? 'flipped' : ''} ${card.isMatched ? 'matched' : ''}"
                         onclick="MemoryMatch.flipCard(${card.id})"
                         style="width: ${cardWidth}px;">
                        <div class="card-front">🧩</div>
                        <div class="card-back">${card.icon}</div>
                    </div>
                `).join('')}
            </div>
        `;
    },
    
    win() {
        Timer.stop();
        const timeBonus = Math.max(0, 2000 - GameState.timer * 3);
        const moveBonus = Math.max(0, 1000 - GameState.moves * 10);
        const finalScore = GameState.score + timeBonus + moveBonus + 1500;
        
        Storage.addScore('memory', finalScore, GameState.moves, GameState.timer, GameState.currentDifficulty);
        showVictoryModal(finalScore);
        Audio.playSound(Audio.successSound);
    }
};

// ==================== LOGIC PUZZLE ====================
const LogicPuzzle = {
    grid: [],
    solution: [],
    size: 5,
    pattern: null,
    
    init(difficulty) {
        const sizes = { easy: 4, medium: 5, hard: 6, expert: 7 };
        this.size = sizes[difficulty] || 5;
        this.generatePattern();
        this.render();
    },
    
    generatePattern() {
        // Generate a simple pattern puzzle
        this.grid = Array(this.size).fill().map(() => Array(this.size).fill(false));
        this.solution = Array(this.size).fill().map(() => Array(this.size).fill(false));
        
        // Create random pattern
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (Math.random() > 0.5) {
                    this.solution[i][j] = true;
                }
            }
        }
    },
    
    toggleCell(row, col) {
        this.grid[row][col] = !this.grid[row][col];
        GameState.moves++;
        document.getElementById('movesDisplay').textContent = GameState.moves;
        Audio.playSound(Audio.moveSound);
        
        this.render();
        
        if (this.checkWin()) {
            this.win();
        }
    },
    
    checkWin() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] !== this.solution[i][j]) {
                    return false;
                }
            }
        }
        return true;
    },
    
    showHint() {
        // Find first incorrect cell
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] !== this.solution[i][j]) {
                    this.grid[i][j] = this.solution[i][j];
                    GameState.moves += 5; // Penalty for hint
                    document.getElementById('movesDisplay').textContent = GameState.moves;
                    this.render();
                    return;
                }
            }
        }
    },
    
    render() {
        const container = document.getElementById('gameContainer');
        const isMobile = window.innerWidth <= 480;
        const isTablet = window.innerWidth <= 768;
        const maxSize = isMobile ? Math.min(350, window.innerWidth - 50) : 
                       isTablet ? Math.min(450, window.innerWidth - 80) : 
                       Math.min(600, window.innerWidth - 100);
        const cellSize = maxSize / this.size;
        
        container.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px;">
                <h3 style="color: var(--text-primary);">Match the Pattern</h3>
                <div style="margin: 20px auto; display: inline-block;">
                    <div class="logic-grid" style="
                        grid-template-columns: repeat(${this.size}, ${cellSize * 0.4}px);
                        padding: 10px;
                        background: var(--bg-secondary);
                        border-radius: 8px;
                    ">
                        ${this.solution.map((row, i) => 
                            row.map((val, j) => `
                                <div class="logic-cell ${val ? 'active' : ''}" 
                                     style="width: ${cellSize * 0.4}px; height: ${cellSize * 0.4}px; cursor: default;">
                                </div>
                            `).join('')
                        ).join('')}
                    </div>
                </div>
            </div>
            <div class="logic-grid" style="
                grid-template-columns: repeat(${this.size}, ${cellSize}px);
                width: ${maxSize}px;
            ">
                ${this.grid.map((row, i) => 
                    row.map((val, j) => `
                        <div class="logic-cell ${val ? 'active' : ''}" 
                             onclick="LogicPuzzle.toggleCell(${i}, ${j})"
                             style="width: ${cellSize}px; height: ${cellSize}px;">
                        </div>
                    `).join('')
                ).join('')}
            </div>
        `;
    },
    
    win() {
        Timer.stop();
        const timeBonus = Math.max(0, 1500 - GameState.timer * 3);
        const moveBonus = Math.max(0, 800 - GameState.moves * 8);
        const finalScore = GameState.score + timeBonus + moveBonus + 1200;
        
        Storage.addScore('logic', finalScore, GameState.moves, GameState.timer, GameState.currentDifficulty);
        showVictoryModal(finalScore);
        Audio.playSound(Audio.successSound);
    }
};

// ==================== GAME INITIALIZATION ====================
function startGame(mode, difficulty) {
    GameState.currentMode = mode;
    GameState.currentDifficulty = difficulty;
    GameState.score = 0;
    GameState.moves = 0;
    
    document.getElementById('levelDisplay').textContent = GameState.currentLevel;
    document.getElementById('scoreDisplay').textContent = 0;
    document.getElementById('movesDisplay').textContent = 0;
    
    document.getElementById('levelSelector').style.display = 'none';
    
    Timer.start();
    
    switch(mode) {
        case 'sliding':
            SlidingPuzzle.init(difficulty);
            break;
        case 'jigsaw':
            JigsawPuzzle.init(difficulty);
            break;
        case 'memory':
            MemoryMatch.init(difficulty);
            break;
        case 'logic':
            LogicPuzzle.init(difficulty);
            break;
    }
}

// ==================== VICTORY MODAL ====================
function showVictoryModal(finalScore) {
    const modal = document.getElementById('victoryModal');
    document.getElementById('finalScore').textContent = finalScore;
    document.getElementById('finalMoves').textContent = GameState.moves;
    document.getElementById('finalTime').textContent = Timer.getFormatted();
    modal.classList.add('active');
}

// ==================== LEADERBOARD ====================
function displayLeaderboard(mode) {
    const list = document.getElementById('leaderboardList');
    const scores = GameState.gameData[mode] || [];
    
    if (scores.length === 0) {
        list.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 40px;">No scores yet. Play some games!</div>';
        return;
    }
    
    list.innerHTML = scores.map((score, index) => `
        <div class="leaderboard-item">
            <div class="leaderboard-rank ${index < 3 ? 'top' : ''}">#${index + 1}</div>
            <div class="leaderboard-info">
                <div class="leaderboard-name">Game ${index + 1}</div>
                <div class="leaderboard-details">
                    ${score.difficulty} • ${score.moves} moves • ${Math.floor(score.time / 60)}:${String(score.time % 60).padStart(2, '0')}
                </div>
            </div>
            <div class="leaderboard-score">${score.score}</div>
        </div>
    `).join('');
}

// ==================== UI HELPERS ====================
function updateSoundButton() {
    const btn = document.getElementById('soundBtn');
    btn.classList.toggle('disabled', !GameState.soundEnabled);
    btn.querySelector('.icon').textContent = GameState.soundEnabled ? '🔊' : '🔇';
}

function updateMusicButton() {
    const btn = document.getElementById('musicBtn');
    btn.classList.toggle('disabled', !GameState.musicEnabled);
    btn.querySelector('.icon').textContent = GameState.musicEnabled ? '🎵' : '🎶';
}

// ==================== EVENT LISTENERS ====================
document.addEventListener('DOMContentLoaded', () => {
    // Load saved data
    Storage.load();
    
    // Mode selection
    document.querySelectorAll('.mode-card').forEach(card => {
        card.addEventListener('click', () => {
            const mode = card.dataset.mode;
            GameState.currentMode = mode;
            ScreenManager.show('gameScreen');
            document.getElementById('levelSelector').style.display = 'block';
            document.getElementById('gameContainer').innerHTML = '<div class="text-center"><h3 style="color: var(--text-primary);">Select a difficulty to start!</h3></div>';
        });
    });
    
    // Level selection
    document.querySelectorAll('.level-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            const difficulty = btn.dataset.level;
            startGame(GameState.currentMode, difficulty);
        });
    });
    
    // Navigation
    document.getElementById('backBtn').addEventListener('click', () => {
        Timer.stop();
        ScreenManager.show('homeScreen');
    });
    
    document.getElementById('tutorialBtn').addEventListener('click', () => {
        ScreenManager.show('tutorialScreen');
    });
    
    document.getElementById('tutorialBackBtn').addEventListener('click', () => {
        ScreenManager.show('homeScreen');
    });
    
    document.getElementById('leaderboardBtn').addEventListener('click', () => {
        ScreenManager.show('leaderboardScreen');
        displayLeaderboard('sliding');
    });
    
    document.getElementById('leaderboardBackBtn').addEventListener('click', () => {
        ScreenManager.show('homeScreen');
    });
    
    // Leaderboard tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            displayLeaderboard(btn.dataset.tab);
        });
    });
    
    // Game actions
    document.getElementById('hintBtn').addEventListener('click', () => {
        Audio.playSound(Audio.clickSound);
        if (GameState.currentMode === 'logic') {
            LogicPuzzle.showHint();
        }
    });
    
    document.getElementById('resetBtn').addEventListener('click', () => {
        Audio.playSound(Audio.clickSound);
        if (confirm('Are you sure you want to reset the puzzle?')) {
            startGame(GameState.currentMode, GameState.currentDifficulty);
        }
    });
    
    document.getElementById('uploadBtn').addEventListener('click', () => {
        document.getElementById('imageUpload').click();
    });
    
    document.getElementById('imageUpload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                GameState.userImage = event.target.result;
                Audio.playSound(Audio.successSound);
                if (GameState.currentMode === 'jigsaw') {
                    startGame('jigsaw', GameState.currentDifficulty);
                }
            };
            reader.readAsDataURL(file);
        }
    });
    
    // Sound controls
    document.getElementById('soundBtn').addEventListener('click', () => {
        GameState.soundEnabled = !GameState.soundEnabled;
        updateSoundButton();
        Storage.save();
        Audio.playSound(Audio.clickSound);
    });
    
    document.getElementById('musicBtn').addEventListener('click', () => {
        GameState.musicEnabled = !GameState.musicEnabled;
        updateMusicButton();
        Storage.save();
        Audio.toggleMusic();
    });
    
    // Theme
    document.getElementById('themeBtn').addEventListener('click', () => {
        document.getElementById('themeModal').classList.add('active');
        Audio.playSound(Audio.clickSound);
    });
    
    document.getElementById('closeThemeModal').addEventListener('click', () => {
        document.getElementById('themeModal').classList.remove('active');
    });
    
    document.querySelectorAll('.theme-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.dataset.theme;
            GameState.theme = theme;
            document.body.setAttribute('data-theme', theme);
            Storage.save();
            Audio.playSound(Audio.clickSound);
        });
    });
    
    // Victory modal
    document.getElementById('nextLevelBtn').addEventListener('click', () => {
        document.getElementById('victoryModal').classList.remove('active');
        GameState.currentLevel++;
        startGame(GameState.currentMode, GameState.currentDifficulty);
    });
    
    document.getElementById('replayBtn').addEventListener('click', () => {
        document.getElementById('victoryModal').classList.remove('active');
        startGame(GameState.currentMode, GameState.currentDifficulty);
    });
    
    document.getElementById('homeBtn').addEventListener('click', () => {
        document.getElementById('victoryModal').classList.remove('active');
        ScreenManager.show('homeScreen');
    });
    
    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
    
    // Start background music if enabled
    if (GameState.musicEnabled) {
        Audio.toggleMusic();
    }
});
