(function() {
    'use strict';

    // 1. Remove old instance if already running to prevent duplication
    const oldContainer = document.getElementById('console-tetris-container');
    if (oldContainer) oldContainer.remove();

    // 2. Build Floating Retro UI Layer
    const container = document.createElement('div');
    container.id = 'console-tetris-container';
    
    // Inject clean reset styles directly to bypass host website CSS pollution
    Object.assign(container.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        width: '240px',
        backgroundColor: '#111111',
        color: '#ffffff',
        fontFamily: 'monospace',
        border: '3px solid #333333',
        boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
        zIndex: '9999999',
        padding: '15px',
        borderRadius: '8px',
        textAlign: 'center',
        userSelect: 'none',
        boxSizing: 'content-box',
        display: 'block'
    });

    container.innerHTML = `
        <div style="font-size: 20px; font-weight: bold; letter-spacing: 3px; margin-bottom: 5px; color: #ff0d72;">TETRIS</div>
        <div id="c-tetris-score" style="font-size: 16px; margin-bottom: 10px; color: #00dcff;">Score: 0</div>
        <canvas id="c-tetris-canvas" width="240" height="400" style="background: #000; border: 1px solid #444; display: block; margin: 0 auto;"></canvas>
        <div style="margin-top: 10px; font-size: 11px; color: #888; line-height: 1.4;">
            ← / → : Move | ↑ : Rotate<br>
            ↓ : Soft Drop | Space : Hard Drop<br>
            <strong style="color: #fff;">Press [ \` ] : Toggle & Pause</strong><br>
            <span id="c-tetris-close" style="color: #ff3333; cursor: pointer; text-decoration: underline; font-weight: bold; display: inline-block; margin-top: 5px;">[Close Game]</span>
        </div>
    `;
    document.body.appendChild(container);

    // 3. Engine Initialization
    const canvas = document.getElementById('c-tetris-canvas');
    const context = canvas.getContext('2d');
    const scoreElement = document.getElementById('c-tetris-score');
    
    context.scale(20, 20); // Matrix COLxROW scaled up

    const ROW = 20;
    const COL = 12;
    let score = 0;
    let gameActive = true;
    let isVisible = true;

    function createMatrix(w, h) {
        const matrix = [];
        while (h--) { matrix.push(new Array(w).fill(0)); }
        return matrix;
    }

    let arena = createMatrix(COL, ROW);
    const COLORS = [null, '#FF0D72', '#0DC2FF', '#0DFF72', '#F538FF', '#FF8E0D', '#FFE138', '#3877FF'];

    function createPiece(type) {
        if (type === 'T') return [[0, 1, 0], [1, 1, 1], [0, 0, 0]];
        if (type === 'I') return [[0, 2, 0, 0], [0, 2, 0, 0], [0, 2, 0, 0], [0, 2, 0, 0]];
        if (type === 'Z') return [[3, 3, 0], [0, 3, 3], [0, 0, 0]];
        if (type === 'S') return [[0, 4, 4], [4, 4, 0], [0, 0, 0]];
        if (type === 'J') return [[0, 5, 0], [0, 5, 0], [5, 5, 0]];
        if (type === 'L') return [[0, 6, 0], [0, 6, 0], [0, 6, 6]];
        if (type === 'O') return [[7, 7], [7, 7]];
    }

    const player = { pos: {x: 0, y: 0}, matrix: null };

    // 4. Game Logic & Collision Routines
    function collide(arena, player) {
        const [m, o] = [player.matrix, player.pos];
        for (let r = 0; r < m.length; ++r) {
            for (let c = 0; c < m[r].length; ++c) {
                if (m[r][c] !== 0 && (arena[r + o.y] && arena[r + o.y][c + o.x]) !== 0) {
                    return true;
                }
            }
        }
        return false;
    }

    // New helper to strictly check if the piece is currently resting on something solid
    function isGrounded(arena, player) {
        player.pos.y++;
        const grounded = collide(arena, player);
        player.pos.y--;
        return grounded;
    }

    function lockPiece() {
        merge(arena, player);
        playerReset();
        arenaSweep();
        updateScore();
    }

    function merge(arena, player) {
        player.matrix.forEach((row, r) => {
            row.forEach((value, c) => {
                if (value !== 0) { arena[r + player.pos.y][c + player.pos.x] = value; }
            });
        });
    }

    function arenaSweep() {
        let rowCount = 1;
        outer: for (let r = arena.length - 1; r >= 0; --r) {
            for (let c = 0; c < arena[r].length; ++c) {
                if (arena[r][c] === 0) { continue outer; }
            }
            const row = arena.splice(r, 1).fill(0);
            arena.unshift(row);
            ++r;
            score += rowCount * 10;
            rowCount *= 2;
        }
    }

    function drawMatrix(matrix, offset) {
        matrix.forEach((row, r) => {
            row.forEach((value, c) => {
                if (value !== 0) {
                    context.fillStyle = COLORS[value];
                    context.fillRect(c + offset.x, r + offset.y, 1, 1);
                }
            });
        });
    }

    function draw() {
        context.fillStyle = '#000';
        context.fillRect(0, 0, canvas.width, canvas.height);
        drawMatrix(arena, {x: 0, y: 0});
        drawMatrix(player.matrix, player.pos);
    }

    let dropCounter = 0;
    let dropInterval = 1000;
    let lastTime = 0;

    function update(time = 0) {
        if (!gameActive) return;
        
        const deltaTime = time - lastTime;
        lastTime = time;

        if (isVisible) {
            dropCounter += deltaTime;
            if (dropCounter > dropInterval) {
                playerDrop();
            }
            draw();
        }
        
        requestAnimationFrame(update);
    }

    function playerDrop() {
        player.pos.y++;
        if (collide(arena, player)) {
            player.pos.y--;
            lockPiece();
        }
        dropCounter = 0;
    }

    function playerMove(dir) {
        // FIX: Block sliding if the piece is already resting on something solid
        if (isGrounded(arena, player)) return;

        player.pos.x += dir;
        if (collide(arena, player)) { player.pos.x -= dir; }
    }

    function playerReset() {
        const pieces = 'ILJOTSZ';
        player.matrix = createPiece(pieces[pieces.length * Math.random() | 0]);
        player.pos.y = 0;
        player.pos.x = (arena.length / 2 | 0) - (player.matrix.length / 2 | 0);
        
        if (collide(arena, player)) {
            arena.forEach(row => row.fill(0));
            score = 0;
            updateScore();
        }
    }

    function playerRotate(dir) {
        // FIX: Block rotation changes if the piece is already resting on something solid
        if (isGrounded(arena, player)) return;

        const pos = player.pos.x;
        let offset = 1;
        rotate(player.matrix, dir);
        while (collide(arena, player)) {
            player.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > player.matrix.length) {
                rotate(player.matrix, -dir);
                player.pos.x = pos;
                return;
            }
        }
    }

    function rotate(matrix, dir) {
        for (let r = 0; r < matrix.length; ++r) {
            for (let c = 0; c < r; ++c) {
                [matrix[c][r], matrix[r][c]] = [matrix[r][c], matrix[c][r]];
            }
        }
        if (dir > 0) { matrix.forEach(row => row.reverse()); } 
        else { matrix.reverse(); }
    }

    function updateScore() {
        scoreElement.innerText = `Score: ${score}`;
    }

    // 5. Input Interceptors
    function handleKeyDown(event) {
        if (!gameActive) return;

        if (event.key === '`') {
            event.preventDefault();
            isVisible = !isVisible;
            container.style.display = isVisible ? 'block' : 'none';
            if (isVisible) {
                lastTime = performance.now();
            }
            return;
        }

        if (!isVisible) return;

        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
            event.preventDefault();
        }

        if (event.key === 'ArrowLeft') playerMove(-1);
        else if (event.key === 'ArrowRight') playerMove(1);
        else if (event.key === 'ArrowDown') playerDrop();
        else if (event.key === 'ArrowUp') playerRotate(1);
        else if (event.key === ' ') {
            while (!collide(arena, player)) { player.pos.y++; }
            player.pos.y--;
            lockPiece();
        }
    }
    document.addEventListener('keydown', handleKeyDown);

    // 6. Clean Exit Implementation
    document.getElementById('c-tetris-close').addEventListener('click', () => {
        gameActive = false;
        document.removeEventListener('keydown', handleKeyDown);
        container.remove();
        console.log("Tetris engine successfully unloaded.");
    });

    // Start Execution
    playerReset();
    updateScore();
    update();
    console.log("Tetris floor lock updated! Blocks can no longer move once touching a surface.");
})();
