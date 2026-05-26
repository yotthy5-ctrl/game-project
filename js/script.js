const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const ui = document.getElementById("ui");
const retryBtn = document.getElementById("retryBtn");
const clearScreen = document.getElementById("clearScreen");
const clearBtn = document.getElementById("clearBtn");
const clearText = document.getElementById("clearText");

// ボタンイベント
clearBtn.addEventListener("click", nextLevel);
retryBtn.addEventListener("click", () => resetGame(false));

const tileSize = 40;
const ROWS = 21;
const COLS = 21;

// =====================
// 画像読み込み
// =====================
const poopImg = new Image(); poopImg.src = "images/poop.png";
const starImg = new Image(); starImg.src = "images/star.png";
const drinkImg = new Image(); drinkImg.src = "images/drink.png";
const playerImg = new Image(); playerImg.src = "images/player.png";
const enemyImg = new Image(); enemyImg.src = "images/enemy.png";
const goalImg = new Image(); goalImg.src = "images/goal.png";
const sharkImg = new Image(); sharkImg.src = "images/shark.png";
const bombImg = new Image(); bombImg.src = "images/bomb.png";
const healImg = new Image(); healImg.src = "images/heal.png";
const hawkImg = new Image(); hawkImg.src = "images/hawk.png";
const foxImg = new Image(); foxImg.src = "images/fox.png";
const snowmanImg = new Image(); snowmanImg.src = "images/snowman.png";
const yetiImg = new Image(); yetiImg.src = "images/yeti.png";
const ufoImg = new Image(); ufoImg.src = "images/ufo.png";
const fireImg = new Image(); fireImg.src = "images/fire.png";
const dragonImg = new Image(); dragonImg.src = "images/dragon.png";

// =====================
// ゲーム状態・変数宣言
// =====================
let level = 1;
let player = { x: 1, y: 1 };
let goal = { x: COLS - 2, y: ROWS - 2 };
let enemy = { x: COLS - 2, y: 1 };
let visited = [{ x: 1, y: 1 }];
let maze = Array.from({ length: ROWS }, () => Array(COLS).fill(1));
// 変数宣言が集まっている場所（45行目あたり）に追加
let deathCount = 0; // 総死亡回数を記録する変数

// トラップ・敵リスト
let traps = [];
const poopCount = 8;
const starCount = 6;
const drinkCount = 4;

let ufos = [];
let sharks = [];
let hawks = [];
let foxes = [];
let snowmen = [];
let yetis = [];
let fallingEnemies = [];

// レベル5用
let fires = [];
let dragons = [];
let sparks = [];
let ouchTimer = 0;

// エフェクト用粒子
let stars = [];
let bubbles = [];
let leaves = [];
let snows = [];

// タイマー・ステータス
let moveDelay = 0;
let enemyDelay = 0;
let slowTimer = 0;
let floatTimer = 0;
let invincibleTimer = 0;
let spinTimer = 0;
let spinAngle = 0;
let shakeTimer = 0;

let startTime = 0;
let currentTime = 0;
let bestTime = parseFloat(localStorage.getItem("bestTime")) || null;
let isStarted = false;
let isGameOver = false;
let isCleared = false;
let enemyActive = false;

let maxHP = 5;
let hp = maxHP;
let effectTimer = 0;
let effectText = "";

const keys = {};

// 背景キャッシュ用
const bgCanvas = document.createElement("canvas");
const bgCtx = bgCanvas.getContext("2d");
bgCanvas.width = COLS * tileSize;
bgCanvas.height = ROWS * tileSize;
canvas.width = COLS * tileSize;
canvas.height = ROWS * tileSize;

// =====================
// イベントリスナー
// =====================
window.addEventListener("load", () => {
  canvas.tabIndex = 1000;
  canvas.focus();
});
document.addEventListener("keydown", (e) => { keys[e.code] = true; });
document.addEventListener("keyup", (e) => { keys[e.code] = false; });

// =====================
// 迷路生成ロジック
// =====================
function generateMaze() {
  function carve(x, y) {
    const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]];
    dirs.sort(() => Math.random() - 0.5);
    for (let [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (ny > 0 && ny < ROWS && nx > 0 && nx < COLS && maze[ny][nx] === 1) {
        maze[y + dy / 2][x + dx / 2] = 0;
        maze[ny][nx] = 0;
        carve(nx, ny);
      }
    }
  }
  maze[1][1] = 0;
  carve(1, 1);
}

function addLoops() {
  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (maze[y][x] === 1) {
        let paths = 0;
        if (maze[y - 1][x] === 0) paths++;
        if (maze[y + 1][x] === 0) paths++;
        if (maze[y][x - 1] === 0) paths++;
        if (maze[y][x + 1] === 0) paths++;

        let chance = 0.3;
        if (x > 5 && x < COLS - 5 && y > 5 && y < ROWS - 5) {
          chance = 0.5;
        }
        if (paths >= 3 && Math.random() < chance) {
          maze[y][x] = 0;
        }
      }
    }
  }
}

function carveGuaranteedPath() {
  let x = 1;
  let y = 1;
  maze[y][x] = 0;
  while (x !== COLS - 2 || y !== ROWS - 2) {
    if (x < COLS - 2 && Math.random() < 0.5) x++;
    else if (y < ROWS - 2) y++;
    else if (x < COLS - 2) x++;
    maze[y][x] = 0;
  }
}

function renderMazeBackground() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      let px = x * tileSize;
      let py = y * tileSize;
      bgCtx.shadowColor = "#66ccff";
      bgCtx.shadowBlur = level === 5 ? 0 : 8;

      if (maze[y][x]) {
        bgCtx.fillStyle =
          level === 1 ? "#1a1a33" :
            level === 2 ? "#002233" :
              level === 3 ? "#0b2a13" :
                level === 4 ? "#dff6ff" : "#2b0f0f";
      } else {
        bgCtx.fillStyle =
          level === 1 ? "#5454e4" :
            level === 2 ? "#66ccff" :
              level === 3 ? "#2e8b57" :
                level === 4 ? "#9fe8ff" : "#ffa64d";
      }
      bgCtx.fillRect(px, py, tileSize, tileSize);
      bgCtx.strokeStyle = "rgba(255,255,255,0.15)";
      bgCtx.strokeRect(px, py, tileSize, tileSize);
      bgCtx.shadowBlur = 0;
    }
  }
}

// =====================
// 初期化・リセット
// =====================
function initStars() {
  stars = [];
  for (let i = 0; i < 10; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: Math.random() * 20 + 10,
      speed: Math.random() * 4 + 3,
      angle: Math.PI / 4 + Math.random() * 0.3
    });
  }
}

// 💡 引数 keepHP を追加（指定しない場合は通常のリセットになるように false にしておく）
function resetGame(keepHP = false) {
  maze = Array.from({ length: ROWS }, () => Array(COLS).fill(1));
  generateMaze();
  carveGuaranteedPath();
  addLoops();

  // リスト類のクリア（省略せずにそのまま残してください）
  traps = []; ufos = []; sharks = []; hawks = []; foxes = [];
  snowmen = []; yetis = []; snows = []; fallingEnemies = [];
  fires = []; dragons = []; sparks = []; leaves = []; bubbles = [];

  let empty = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (maze[y][x] === 0 && !(x === 1 && y === 1) && !(x === goal.x && y === goal.y)) {
        empty.push({ x, y });
      }
    }
  }
  empty.sort(() => Math.random() - 0.5);
  function pick() { return empty.pop(); }

  for (let i = 0; i < poopCount; i++) { let p = pick(); if (p) traps.push({ ...p, type: "poop" }); }
  for (let i = 0; i < starCount; i++) { let p = pick(); if (p) traps.push({ ...p, type: "star" }); }
  for (let i = 0; i < drinkCount; i++) { let p = pick(); if (p) traps.push({ ...p, type: "drink" }); }

  player = { x: 1, y: 1 };
  enemy = { x: COLS - 2, y: 1 };
  visited = [{ x: 1, y: 1 }];

  slowTimer = 0; floatTimer = 0; invincibleTimer = 0; spinTimer = 0; ouchTimer = 0; shakeTimer = 0;

  // 💡 【ここを修正】keepHPが true のときはHPをそのまま、false のときだけ満タンにする
  if (!keepHP) {
    hp = maxHP;
  }

  startTime = 0; currentTime = 0;
  isStarted = false; isGameOver = false; isCleared = false; enemyActive = false;

  retryBtn.style.display = "none";
  clearScreen.style.display = "none";

  updateUIState();
  initStars();
  renderMazeBackground();
  canvas.focus();
}

// レベル変更
// レベル変更
function nextLevel() {
  level++;
  if (level > 5) {
    level = 1;
    deathCount = 0; // 💡 レベル5を終えて最初に戻るときだけ、ゲームオーバー回数を0に戻す
    alert("全ステージクリア！最初から始めます！");
    resetGame();
  } else {
    resetGame(true); // レベル2〜5へ進むときはHPを引き継ぎ、deathCountもそのままキープ！
  }
}

// =====================
// 更新・移動処理
// =====================
function movePlayer() {
  if (isGameOver || isCleared) return;
  if (spinTimer > 0) return;
  if (ouchTimer > 0) return;
  if (moveDelay > 0) return;

  let nx = player.x;
  let ny = player.y;

  if (keys["ArrowLeft"]) nx--;
  else if (keys["ArrowRight"]) nx++;
  else if (keys["ArrowUp"]) ny--;
  else if (keys["ArrowDown"]) ny++;

  if (nx === player.x && ny === player.y) return;

  if (slowTimer > 0) moveDelay = 10;
  else if (floatTimer > 0) moveDelay = 7;
  else moveDelay = 4;

  if (maze[ny] && maze[ny][nx] === 0) {
    if (!isStarted) {
      startTime = Date.now();
      isStarted = true;
      enemyActive = true;
    }
    player.x = nx;
    player.y = ny;

    if (!visited.some(p => p.x === nx && p.y === ny)) {
      visited.push({ x: nx, y: ny });
    }

    let trap = traps.find(t => t.x === nx && t.y === ny);
    if (trap) {
      if (trap.type === "poop") { slowTimer = 120; effectTimer = 60; effectText = "💩 スピードダウン"; }
      if (trap.type === "star") { invincibleTimer = 180; effectTimer = 60; effectText = "⭐ 無敵！"; }
      if (trap.type === "drink") { slowTimer = 0; effectTimer = 60; effectText = "🥤 スピード回復！"; }
      traps = traps.filter(t => t !== trap);
    }
  }

  if (player.x === goal.x && player.y === goal.y) {
    isCleared = true;

    // ベストタイムの更新
    if (bestTime === null || currentTime < bestTime) {
      bestTime = currentTime;
      localStorage.setItem("bestTime", bestTime);
    }

    if (level === 5) {
      // 🎉 レベル5（最終ステージ）クリア時のトータルリザルト表示
      clearText.innerHTML = `
            <span style="font-size: 32px; color: gold; font-weight: bold;">✨ALL STAGE CLEAR!✨</span><br><br>
            BEST TIME: ${bestTime.toFixed(1)}s<br>
            GAME OVER: <span style="color: #ff4d4d; font-weight: bold;">${deathCount}</span><br><br>
            CONGRATULATIONS!!
        `;
      // レベル5クリア時は「次へ」ボタンを隠すか、テキストを「最初から」に変えると親切です
      clearBtn.innerText = "PLAY AGAIN";
    } else {
      // 通常のステージクリア表示
      clearText.innerHTML = `CLEAR! ${currentTime.toFixed(1)}s`;
      clearBtn.innerText = "NEXT STAGE";
    }

    clearScreen.style.display = "flex";
  }
}

function moveEnemy() {
  if (!enemyActive || isGameOver || isCleared) return;

  let dx = player.x - enemy.x;
  let dy = player.y - enemy.y;
  let dist = Math.abs(dx) + Math.abs(dy); // マンハッタン距離

  let moveInterval = 30;
  let speedMode = false;

  // ★ここがポイント（近距離でモード切替）
  if (dist < 3) {
    moveInterval = 2;     // 超高速
    speedMode = true;
  }
  else if (dist < 6) {
    moveInterval = 5;     // かなり速い
    speedMode = true;
  }
  else if (dist < 10) {
    moveInterval = 10;    // ちょい追い
  }

  enemyDelay++;
  if (enemyDelay < moveInterval) return;
  enemyDelay = 0;

  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 }
  ];

  let candidates = dirs
    .map(d => ({ x: enemy.x + d.x, y: enemy.y + d.y }))
    .filter(p => maze[p.y] && maze[p.y][p.x] === 0);

  if (candidates.length === 0) return;

  let next;

  if (speedMode) {
    // ★モード：ガチ追跡（最短距離を選ぶ）
    let best = candidates.map(p => {
      let d = Math.abs(p.x - player.x) + Math.abs(p.y - player.y);
      return { ...p, d };
    });

    best.sort((a, b) => a.d - b.d);
    next = best[0];

  } else {
    // 通常：今のランダムAI
    let scored = candidates.map(p => {
      let d = Math.abs(p.x - player.x) + Math.abs(p.y - player.y);
      return { ...p, score: d + Math.random() * 2 };
    });

    scored.sort((a, b) => a.score - b.score);
    next = (Math.random() < 0.2)
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : scored[0];
  }

  enemy.x = next.x;
  enemy.y = next.y;

  // 接触判定（そのまま）
  if (enemy.x === player.x && enemy.y === player.y) {
    if (invincibleTimer <= 0) {
      isGameOver = true;
      deathCount++;
      retryBtn.style.display = "block";
    }
  }
}

// 各種ギミック生成・更新
function spawnFallingEnemy() {
  let x = Math.floor(Math.random() * COLS);
  let isHeal = Math.random() < 0.3;
  fallingEnemies.push({ x: x, y: 0, speed: 0.05 + Math.random() * 0.05, type: isHeal ? "heal" : "damage" });
}
function updateFallingEnemies() {
  for (let e of fallingEnemies) e.y += e.speed;
  fallingEnemies = fallingEnemies.filter(e => e.y < ROWS);
}

function spawnUfo() { ufos.push({ x: -2, baseY: Math.random() * (ROWS - 4) + 2, y: 0, speed: 0.04, wave: Math.random() * Math.PI * 2 }); }
function updateUfos() {
  if (!enemyActive) return;
  for (let u of ufos) { u.x += u.speed; u.wave += 0.05; u.y = u.baseY + Math.sin(u.wave) * 0.4; }
  ufos = ufos.filter(u => u.x < COLS + 2);
}

function spawnShark() { sharks.push({ x: Math.random() < 0.5 ? -1 : COLS, y: Math.floor(Math.random() * ROWS), speed: 0.05, dir: Math.random() < 0.5 ? 1 : -1 }); }
function updateSharks() {
  if (!enemyActive) return;
  for (let s of sharks) s.x += s.dir * s.speed;
  sharks = sharks.filter(s => s.x > -2 && s.x < COLS + 2);
}

function spawnHawk() {
  let speed = 0.05, spacing = 1.2;
  let isRouteA = Math.random() < 0.5;
  let baseX = isRouteA ? COLS + 1 : -1;
  let speedX = isRouteA ? speed : -speed;
  for (let i = 0; i < 3; i++) {
    hawks.push({ x: baseX + (i * (isRouteA ? spacing : -spacing)), y: -1 + (i * -spacing), speedX: speedX, speedY: speed });
  }
}
function updateHawks() {
  for (let h of hawks) { h.x -= h.speedX; h.y += h.speedY; }
  hawks = hawks.filter(h => h.x > -5 && h.x < COLS + 5 && h.y < ROWS + 5);
}

function spawnFox() { foxes.push({ x: -1, y: Math.floor(Math.random() * ROWS), speed: 0.04 }); }
function updateFoxes() {
  for (let f of foxes) f.x += f.speed;
  foxes = foxes.filter(f => f.x < COLS + 2);
}

function spawnSnow() { snows.push({ x: Math.random() * canvas.width, y: -10, size: 2 + Math.random() * 4, speed: 0.5 + Math.random() }); }
function updateSnow() { for (let s of snows) s.y += s.speed; snows = snows.filter(s => s.y < canvas.height); }

function spawnSnowman() { snowmen.push({ x: Math.floor(Math.random() * COLS), y: -1, speed: 0.02 }); }
function updateSnowmenList() {
  for (let s of snowmen) s.y += s.speed;
  snowmen = snowmen.filter(s => s.y < ROWS + 2);
}

function spawnYeti() { yetis.push({ x: -2, baseY: Math.random() * (ROWS - 4) + 2, y: 0, speed: 0.03, wave: Math.random() * Math.PI * 2 }); }
function updateYetis() {
  for (let y of yetis) { y.x += y.speed; y.wave += 0.04; y.y = y.baseY + Math.sin(y.wave) * 1.5; }
  yetis = yetis.filter(y => y.x < COLS + 2);
}

function spawnFire() { fires.push({ x: Math.floor(Math.random() * COLS), y: ROWS + 1, speed: 0.05 }); }
function updateFires() {
  for (let f of fires) f.y -= f.speed;
  fires = fires.filter(f => f.y > -2);
}

function spawnDragon() {
  let fromLeft = Math.random() < 0.5;
  let startX = fromLeft ? -2 : COLS + 1;
  let speedX = 0.03;
  let dir = fromLeft ? 1 : -1;
  let baseY = Math.floor(Math.random() * (ROWS - 4)) + 1;
  for (let i = 0; i < 3; i++) {
    dragons.push({ x: startX, y: baseY + i, speed: speedX, dir: dir });
  }
}
function updateDragons() {
  for (let d of dragons) d.x += d.dir * d.speed;
  dragons = dragons.filter(d => d.x > -3 && d.x < COLS + 3);
}

function updateSparks() {
  for (let s of sparks) { s.y -= s.speedY; s.x += s.speedX; s.alpha -= 0.01; }
  sparks = sparks.filter(s => s.y > -10 && s.alpha > 0);
}

function updateStars() {
  for (let s of stars) {
    s.x += Math.cos(s.angle) * s.speed;
    s.y += Math.sin(s.angle) * s.speed;
    if (s.x > canvas.width || s.y > canvas.height) {
      s.x = Math.random() * canvas.width;
      s.y = -20;
    }
  }
}

// 葉っぱエフェクト
function spawnLeaves() { leaves.push({ x: Math.random() * canvas.width, y: -10, speed: 0.5 + Math.random(), size: 4 + Math.random() * 5, rotation: Math.random() * Math.PI }); }
// 葉っぱアップデート
function updateLeaves() {
  for (let l of leaves) { l.y += l.speed; l.x += Math.sin(l.y * 0.05) * 0.5; l.rotation += 0.01; }
  leaves = leaves.filter(l => l.y < canvas.height + 20);
}

// =====================
// 当たり判定
// =====================
function checkFallingCollision() {
  for (let e of fallingEnemies) {
    if (player.x === e.x && player.y === Math.round(e.y)) {
      if (e.type === "damage") {
        if (invincibleTimer <= 0) {
          hp--; effectText = "💥 ダメージ！";
          if (hp <= 0) {
            isGameOver = true;
            deathCount++;
            retryBtn.style.display = "block";
          }
        } else { effectText = "✨ 無効！"; }
      } else if (e.type === "heal") {
        hp = Math.min(maxHP, hp + 1); effectText = "💖 回復！";
      }
      effectTimer = 60; e.y = ROWS + 1;
    }
  }
}

function checkUfoCollision() {
  for (let u of ufos) {
    if (Math.abs(player.x - u.x) < 0.7 && Math.abs(player.y - u.y) < 0.7) {
      effectText = "🛸 ふわふわ浮遊モード！"; effectTimer = 60; floatTimer = 150;
      u.x = COLS + 5; break;
    }
  }
}

function checkSharkCollision() {
  for (let s of sharks) {
    if (player.x === Math.round(s.x) && player.y === Math.round(s.y)) {
      effectText = "🦈 ガブッ！"; effectTimer = 60;
      if (invincibleTimer <= 0) {
        hp -= 1; invincibleTimer = 60;
        if (hp <= 0) {
          isGameOver = true;
          deathCount++;
          retryBtn.style.display = "block";
        }
      }
      break;
    }
  }
}

function checkHawkCollision() {
  for (let h of hawks) {
    if (player.x === Math.round(h.x) && player.y === Math.round(h.y)) {
      effectText = "🦅 鷹アタック！"; effectTimer = 60;
      spinTimer = 45; // 鷹に当たったらHPは減らさず、くるくる回るだけ
      break;
    }
  }
}

function checkFoxCollision() {
  for (let f of foxes) {
    if (player.x === Math.round(f.x) && player.y === Math.round(f.y)) {
      effectText = "🦊 コンコン！"; effectTimer = 60;

      // 無敵時間中でなければ、HPを1減らす（連続ダメージ防止）
      if (invincibleTimer <= 0) {
        hp--;
        invincibleTimer = 60; // ダメージ後に約1秒間の無敵時間を設定

        // HPが0になったらゲームオーバー
        if (hp <= 0) {
          isGameOver = true;
          deathCount++;
          retryBtn.style.display = "block";
        }
      }
      break;
    }
  }
}

// 雪だるま判定
function checkSnowmanCollision() {
  for (let s of snowmen) {
    if (player.x === s.x && player.y === Math.round(s.y)) {
      if (invincibleTimer <= 0) { shakeTimer = 30; slowTimer = 120; effectText = "☃️ FREEZE!"; }
      else { effectText = "✨ 無効！"; }
      effectTimer = 60; s.y = ROWS + 2; break;
    }
  }
}

function checkYetiCollision() {
  for (let y of yetis) {
    if (Math.abs(player.x - y.x) < 0.7 && Math.abs(player.y - y.y) < 0.7) {
      if (invincibleTimer <= 0) {
        hp--; invincibleTimer = 60; effectText = "👹 YETI ATTACK!";
        if (hp <= 0) {
          isGameOver = true;
          deathCount++;
          retryBtn.style.display = "block";
        }
      }
      effectTimer = 60; break;
    }
  }
}

function checkFireCollision() {
  for (let f of fires) {
    if (player.x === Math.round(f.x) && player.y === Math.round(f.y)) {
      if (invincibleTimer <= 0) {
        hp--; effectText = "🔥 アッチ！！"; effectTimer = 60; ouchTimer = 45; shakeTimer = 20;
        if (hp <= 0) {
          isGameOver = true;
          deathCount++;
          retryBtn.style.display = "block";
        }
      } else { effectText = "✨ 無効！"; effectTimer = 60; }
      f.y = -5; break;
    }
  }
}

function checkDragonCollision() {
  for (let d of dragons) {
    if (player.x === Math.round(d.x) && player.y === Math.round(d.y)) {
      if (invincibleTimer <= 0) {
        hp--; invincibleTimer = 60; effectText = "🐉 ドラゴンブレス！"; effectTimer = 60; shakeTimer = 30;
        if (hp <= 0) {
          isGameOver = true;
          deathCount++;
          retryBtn.style.display = "block";
        }
      }
      break;
    }
  }
}

// =====================
// 描画処理
// =====================
function drawMaze() { ctx.drawImage(bgCanvas, 0, 0); }

function drawVisited() {
  visited.forEach(p => {
    ctx.fillStyle =
      level === 1 ? "rgba(255,120,255,0.4)" :
        level === 2 ? "rgba(120,255,255,0.4)" :
          level === 3 ? "rgba(220,255,120,0.4)" :
            level === 4 ? "rgba(255,255,255,0.4)" : "rgba(255, 100, 0, 0.4)";
    ctx.fillRect(p.x * tileSize, p.y * tileSize, tileSize, tileSize);
  });
}

function drawPlayer() {
  let offsetX = 0, offsetY = 0;
  if (shakeTimer > 0) { offsetX = (Math.random() - 0.5) * 10; offsetY = (Math.random() - 0.5) * 10; }
  if (floatTimer > 0) { offsetY -= 12 + Math.sin(Date.now() / 150) * 5; }
  if (ouchTimer > 0) { offsetY -= Math.sin((ouchTimer / 45) * Math.PI) * 25; }

  ctx.save();
  if (invincibleTimer > 0) { ctx.shadowColor = "yellow"; ctx.shadowBlur = 25; }
  ctx.translate(player.x * tileSize + tileSize / 2 + offsetX, player.y * tileSize + tileSize / 2 + offsetY);

  if (spinTimer > 0) { spinAngle += 0.25; ctx.rotate(spinAngle); }
  ctx.drawImage(playerImg, -(tileSize - 8) / 2, -(tileSize - 8) / 2, tileSize - 8, tileSize - 8);
  ctx.restore();
}

function drawGoal() {
  ctx.save();
  ctx.shadowColor = "yellow"; ctx.shadowBlur = 20;
  ctx.drawImage(goalImg, goal.x * tileSize + 4, goal.y * tileSize + 4, tileSize - 8, tileSize - 8);
  ctx.restore();
}

function drawEnemy() { ctx.drawImage(enemyImg, enemy.x * tileSize + 4, enemy.y * tileSize + 4, tileSize - 8, tileSize - 8); }
function drawTraps() {
  traps.forEach(t => {
    let img = t.type === "poop" ? poopImg : t.type === "star" ? starImg : drinkImg;
    ctx.drawImage(img, t.x * tileSize + 4, t.y * tileSize + 4, tileSize - 8, tileSize - 8);
  });
}

function drawFallingEnemies() {
  for (let e of fallingEnemies) {
    let img = e.type === "heal" ? healImg : bombImg;
    ctx.drawImage(img, e.x * tileSize + 4, e.y * tileSize + 4, tileSize - 8, tileSize - 8);
  }
}
function drawUfos() { if (level === 1) ufos.forEach(u => ctx.drawImage(ufoImg, u.x * tileSize + 4, u.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawSharks() { if (level === 2) sharks.forEach(s => ctx.drawImage(sharkImg, s.x * tileSize + 4, s.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawHawks() { if (level === 3) hawks.forEach(h => ctx.drawImage(hawkImg, h.x * tileSize + 4, h.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawFoxes() { if (level === 3) foxes.forEach(f => ctx.drawImage(foxImg, f.x * tileSize + 4, f.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawSnow() { ctx.fillStyle = "rgba(255,255,255,0.8)"; snows.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill(); }); }
function drawSnowmen() { if (level === 4) snowmen.forEach(s => ctx.drawImage(snowmanImg, s.x * tileSize + 4, s.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawYetis() { if (level === 4) yetis.forEach(y => ctx.drawImage(yetiImg, y.x * tileSize + 4, y.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawFires() { if (level === 5) fires.forEach(f => ctx.drawImage(fireImg, f.x * tileSize + 4, f.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawDragons() { if (level === 5) dragons.forEach(d => ctx.drawImage(dragonImg, d.x * tileSize + 4, d.y * tileSize + 4, tileSize - 8, tileSize - 8)); }
function drawSparks() { sparks.forEach(s => { ctx.fillStyle = `rgba(255, ${150 + Math.random() * 105}, 0, ${s.alpha})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill(); }); }

function drawLeaves() {
  for (let l of leaves) {
    ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.rotation || 0);
    ctx.fillStyle = "rgba(120,255,120,0.45)"; ctx.beginPath(); ctx.moveTo(0, -l.size);
    ctx.quadraticCurveTo(-l.size, 0, 0, l.size); ctx.quadraticCurveTo(l.size, 0, 0, -l.size); ctx.fill();
    ctx.restore();
  }
}

function drawEffectText() {
  if (effectTimer > 0) {
    ctx.save();
    ctx.fillStyle = "yellow";
    ctx.font = "bold 24px sans-serif";
    ctx.shadowColor = "black"; ctx.shadowBlur = 5;
    ctx.textAlign = "center";
    ctx.fillText(effectText, canvas.width / 2, canvas.height / 2 - 50);
    ctx.restore();
  }
}

// =====================
// UI・タイマー更新
// =====================
function updateUIState() {
  if (isStarted && !isGameOver && !isCleared) {
    currentTime = (Date.now() - startTime) / 1000;
  }
  let hpHearts = "💖".repeat(Math.max(0, hp)) + "💀".repeat(Math.max(0, maxHP - hp));
  let bestText = bestTime ? `${bestTime.toFixed(1)}s` : "--";
  ui.innerHTML = `STAGE: ${level} | HP: ${hpHearts} | TIME: ${currentTime.toFixed(1)}s | BEST: ${bestText}`;
}

// =====================
// メインゲームループ
// =====================
function update() {
  if (moveDelay > 0) moveDelay--;
  if (slowTimer > 0) slowTimer--;
  if (floatTimer > 0) floatTimer--;
  if (invincibleTimer > 0) invincibleTimer--;
  if (spinTimer > 0) spinTimer--;
  if (ouchTimer > 0) ouchTimer--;
  if (shakeTimer > 0) shakeTimer--;
  if (effectTimer > 0) effectTimer--;

  if (!isGameOver && !isCleared) {
    movePlayer();

    // 💡 プレイヤーが動き出してから（タイムが刻まれ始めてから）すべての敵の処理を行う
    if (isStarted) {
      moveEnemy(); // 通常の敵の移動

      if (Math.random() < 0.03) spawnFallingEnemy(); // 確率で生成
      updateFallingEnemies();                        // 位置の更新
      checkFallingCollision();                        // プレイヤーとの当たり判定

      // 各ステージの敵の出現や更新処理を、すべてこの中に引っ越します！
      if (level === 1) {
        if (Math.random() < 0.02) spawnUfo();
        updateUfos(); checkUfoCollision();
        updateStars();
        if (Math.random() < 0.05) spawnFallingEnemy();
        updateFallingEnemies(); checkFallingCollision();

      } else if (level === 2) {
        if (Math.random() < 0.02) spawnShark();
        updateSharks(); checkSharkCollision();
        if (Math.random() < 0.05) spawnFallingEnemy();
        updateFallingEnemies(); checkFallingCollision();

      } else if (level === 3) {
        if (Math.random() < 0.01) spawnHawk();
        if (Math.random() < 0.01) spawnFox();
        updateHawks(); updateFoxes();
        checkHawkCollision(); checkFoxCollision();
        if (Math.random() < 0.03) spawnLeaves();
        updateLeaves();

      } else if (level === 4) {
        if (Math.random() < 0.02) spawnSnowman();
        if (Math.random() < 0.01) spawnYeti();
        updateSnowmenList(); updateYetis();
        checkSnowmanCollision(); checkYetiCollision();
        if (Math.random() < 0.3) spawnSnow();
        updateSnow();

      } else if (level === 5) {
        if (Math.random() < 0.03) spawnFire();
        if (Math.random() < 0.01) spawnDragon();
        if (Math.random() < 0.4) { sparks.push({ x: Math.random() * canvas.width, y: canvas.height + 10, size: 2 + Math.random() * 3, speedY: 1 + Math.random() * 2, speedX: (Math.random() - 0.5) * 1, alpha: 1 }); }
        updateFires(); updateDragons(); updateSparks();
        checkFireCollision(); checkDragonCollision();
      }
    } // 💡 currentTime > 0 の締めカッコ
  }
  updateUIState();
}


function draw() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMaze();
  drawVisited();
  drawTraps();

  if (level === 1) drawUfos();
  if (level === 2) { drawSharks(); drawFallingEnemies(); }
  if (level === 3) { drawHawks(); drawFoxes(); drawLeaves(); }
  if (level === 4) { drawSnowmen(); drawYetis(); drawSnow(); }
  if (level === 5) { drawFires(); drawDragons(); drawSparks(); }

  drawFallingEnemies();

  drawGoal();
  drawEnemy();
  drawPlayer();
  drawEffectText();
  updateAndDrawFireworks();

  if (isGameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "red";
    ctx.font = "bold 60px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
  }
}

// =====================
// 花火エフェクトシステム
// =====================
let fireworks = [];

// 花火を打ち上げる関数
function spawnFirework() {
  // 画面の下の方から打ち上げる
  const x = Math.random() * canvas.width;
  const y = canvas.height;
  const targetY = Math.random() * (canvas.height * 0.5); // 画面の上半分で爆発させる
  const speed = Math.random() * 3 + 4;

  fireworks.push({
    x: x,
    y: y,
    targetY: targetY,
    speed: speed,
    exploded: false,
    particles: [],
    color: `hsl(${Math.random() * 360}, 100%, 60%)` // ランダムな色
  });
}

// 花火の更新と描画
function updateAndDrawFireworks() {
  // レベル5かつクリア状態のときだけ、確率で新しい花火を打ち上げる
  if (level === 5 && isCleared && Math.random() < 0.03) {
    spawnFirework();
  }

  for (let i = fireworks.length - 1; i >= 0; i--) {
    let f = fireworks[i];

    if (!f.exploded) {
      // 🚀 打ち上げ中の処理
      f.y -= f.speed;

      // 火の粉の軌跡を描画
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
      ctx.fill();

      // 目標の高さに達したら爆発！
      if (f.y <= f.targetY) {
        f.exploded = true;
        // 💥 爆発の粒子（パーティクル）を生成
        for (let p = 0; p < 40; p++) {
          const angle = Math.random() * Math.PI * 2;
          const pSpeed = Math.random() * 3 + 1;
          f.particles.push({
            x: f.x,
            y: f.y,
            vx: Math.cos(angle) * pSpeed,
            vy: Math.sin(angle) * pSpeed,
            alpha: 1,
            decay: Math.random() * 0.015 + 0.01 // 消えていく速度
          });
        }
      }
    } else {
      // 💥 爆発後の粒子の処理
      let hasAliveParticles = false;

      for (let p of f.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04; // ほんの少し重力で垂れ下がる演出
        p.alpha -= p.decay;

        if (p.alpha > 0) {
          hasAliveParticles = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = f.color;
          ctx.shadowColor = f.color;
          ctx.shadowBlur = 10; // 光るエフェクト
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // すべての粒子が消えたらリストから削除
      if (!hasAliveParticles) {
        fireworks.splice(i, 1);
      }
    }
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// 最初のゲーム開始
resetGame();
gameLoop();