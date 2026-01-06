// Canvas セットアップ
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ゲーム定数
const FRICTION = 0.95;
const BASE_ACCELERATION = 0.5;
const INITIAL_RADIUS = 15;
const SNOW_PARTICLE_RADIUS = 5;
const BOSS_WIDTH = 100;
const BOSS_HEIGHT = 150;
const BOSS_INITIAL_HP = 100;
const BOSS_SHOOT_INTERVAL = 1200; // 1.2秒ごとに発射（短縮）
const BOSS_BULLET_SPEED = 3;
const BOSS_BULLET_RADIUS = 8;
const ROCK_RADIUS = 30;

// BGMの読み込み
const bgm = new Audio('BGM.mp3');
bgm.loop = true;
bgm.volume = 0.5;
let isBGMMuted = false;

// 効果音の読み込み
const shotSound = new Audio('shot.mp3');
shotSound.volume = 0.6;
const punchSound = new Audio('punch.mp3');
punchSound.volume = 0.6;

// ゲーム状態
let gameState = 'menu'; // 'menu', 'playing', 'stageClear', or 'gameClear'
let currentStage = 1;
let stageWidth = 1600; // ステージの幅
let cameraX = 0; // カメラのX位置
let keys = {};

// プレイヤー
const player = {
    x: 100,
    y: canvas.height / 2,
    vx: 0,
    vy: 0,
    radius: INITIAL_RADIUS
};

// ボス
const boss = {
    x: 0,
    y: canvas.height / 2 - BOSS_HEIGHT / 2,
    width: BOSS_WIDTH,
    height: BOSS_HEIGHT,
    hp: BOSS_INITIAL_HP,
    maxHp: BOSS_INITIAL_HP,
    lastShootTime: 0,
    image: null
};

// 雪の粒子（プレイヤーが成長するためのリソース）
let snowParticles = [];

// ボスが発射した弾（氷の塊）
let bossBullets = [];

// 障害物（岩）
let rocks = [];

// キーボード入力処理
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    
    // メニュー画面でスペースキーでゲーム開始
    if (e.key === ' ' && gameState === 'menu') {
        e.preventDefault();
        gameState = 'playing';
        initStage(1);
        // BGMを再生（ミュートされていない場合）
        if (!isBGMMuted) {
            bgm.play().catch(err => console.log('BGMの再生に失敗しました:', err));
        }
    }
    
    // ステージクリア時にスペースキーで次のステージへ
    if (e.key === ' ' && gameState === 'stageClear') {
        e.preventDefault();
        initStage(currentStage + 1);
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// マウスクリック処理（BGMボタン用）
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // BGMボタンの位置（右上）
    const buttonX = canvas.width - 100;
    const buttonY = 10;
    const buttonWidth = 90;
    const buttonHeight = 30;
    
    // ボタンがクリックされたかチェック
    if (mouseX >= buttonX && mouseX <= buttonX + buttonWidth &&
        mouseY >= buttonY && mouseY <= buttonY + buttonHeight) {
        toggleBGM();
    }
});

// BGMのオンオフ切り替え
function toggleBGM() {
    isBGMMuted = !isBGMMuted;
    if (isBGMMuted) {
        bgm.pause();
    } else {
        if (gameState === 'playing' || gameState === 'stageClear') {
            bgm.play().catch(err => console.log('BGMの再生に失敗しました:', err));
        }
    }
}

// 雪の粒子生成
function spawnSnowParticle() {
    snowParticles.push({
        x: Math.random() * (stageWidth - 200) + 50,
        y: Math.random() * (canvas.height - 100) + 50,
        radius: SNOW_PARTICLE_RADIUS
    });
}

// 岩を生成
function spawnRock(x, y) {
    rocks.push({
        x: x,
        y: y,
        radius: ROCK_RADIUS
    });
}

// ステージ初期化
function initStage(stage) {
    currentStage = stage;
    gameState = 'playing';
    
    // プレイヤーをリセット
    player.x = 100;
    player.y = canvas.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.radius = INITIAL_RADIUS;
    
    // カメラリセット
    cameraX = 0;
    
    // 配列をクリア
    snowParticles = [];
    bossBullets = [];
    rocks = [];
    
    if (stage === 1) {
        // ステージ1の設定
        stageWidth = 1600;
        boss.x = stageWidth - 150;
        boss.y = canvas.height / 2 - BOSS_HEIGHT / 2;
        boss.hp = BOSS_INITIAL_HP;
        boss.maxHp = BOSS_INITIAL_HP;
        
        // ボス画像を読み込み
        boss.image = new Image();
        boss.image.src = 'stage1Boss.png';
        
        // 雪の粒子を生成
        for (let i = 0; i < 25; i++) {
            spawnSnowParticle();
        }
        
        // 障害物（岩）を配置
        spawnRock(600, 200);
        spawnRock(800, 400);
        spawnRock(1000, 250);
    } else if (stage === 2) {
        // ステージ2の設定（より長く、障害物が多い）
        stageWidth = 2400;
        boss.x = stageWidth - 150;
        boss.y = canvas.height / 2 - BOSS_HEIGHT / 2;
        boss.hp = BOSS_INITIAL_HP * 1.5; // HP増加
        boss.maxHp = BOSS_INITIAL_HP * 1.5;
        
        // ボス画像を読み込み
        boss.image = new Image();
        boss.image.src = 'stage2Boss.png';
        
        // 雪の粒子を生成
        for (let i = 0; i < 40; i++) {
            spawnSnowParticle();
        }
        
        // 障害物を多めに配置
        spawnRock(500, 150);
        spawnRock(700, 400);
        spawnRock(900, 250);
        spawnRock(1100, 350);
        spawnRock(1300, 200);
        spawnRock(1500, 450);
        spawnRock(1700, 300);
        spawnRock(1900, 180);
    } else if (stage === 3) {
        // ステージ3の設定
        stageWidth = 3200;
        boss.x = stageWidth - 150;
        boss.y = canvas.height / 2 - BOSS_HEIGHT / 2;
        boss.hp = BOSS_INITIAL_HP * 2.0;
        boss.maxHp = BOSS_INITIAL_HP * 2.0;
        
        // ボス画像を読み込み
        boss.image = new Image();
        boss.image.src = 'stage3Boss.png';
        
        // 雪の粒子を生成
        for (let i = 0; i < 50; i++) {
            spawnSnowParticle();
        }
        
        // 障害物を配置
        spawnRock(400, 180);
        spawnRock(600, 420);
        spawnRock(850, 220);
        spawnRock(1050, 380);
        spawnRock(1300, 150);
        spawnRock(1550, 450);
        spawnRock(1800, 280);
        spawnRock(2050, 200);
        spawnRock(2300, 400);
        spawnRock(2550, 250);
        spawnRock(2800, 350);
    } else if (stage === 4) {
        // ステージ4の設定
        stageWidth = 4000;
        boss.x = stageWidth - 150;
        boss.y = canvas.height / 2 - BOSS_HEIGHT / 2;
        boss.hp = BOSS_INITIAL_HP * 2.5;
        boss.maxHp = BOSS_INITIAL_HP * 2.5;
        
        // ボス画像を読み込み
        boss.image = new Image();
        boss.image.src = 'stage4Boss.png';
        
        // 雪の粒子を生成
        for (let i = 0; i < 60; i++) {
            spawnSnowParticle();
        }
        
        // 障害物を密に配置
        spawnRock(450, 200);
        spawnRock(650, 400);
        spawnRock(850, 180);
        spawnRock(1100, 350);
        spawnRock(1350, 250);
        spawnRock(1600, 420);
        spawnRock(1850, 200);
        spawnRock(2100, 380);
        spawnRock(2350, 280);
        spawnRock(2600, 150);
        spawnRock(2850, 450);
        spawnRock(3100, 320);
        spawnRock(3350, 220);
        spawnRock(3600, 390);
    } else if (stage === 5) {
        // ステージ5の設定（最終ステージ）
        stageWidth = 5000;
        boss.x = stageWidth - 150;
        boss.y = canvas.height / 2 - BOSS_HEIGHT / 2;
        boss.hp = BOSS_INITIAL_HP * 3.0;
        boss.maxHp = BOSS_INITIAL_HP * 3.0;
        
        // ボス画像を読み込み
        boss.image = new Image();
        boss.image.src = 'stage5Boss.png';
        
        // 雪の粒子を生成
        for (let i = 0; i < 70; i++) {
            spawnSnowParticle();
        }
        
        // 障害物を最も多く配置
        spawnRock(400, 220);
        spawnRock(600, 380);
        spawnRock(800, 160);
        spawnRock(1000, 420);
        spawnRock(1250, 280);
        spawnRock(1500, 180);
        spawnRock(1750, 400);
        spawnRock(2000, 240);
        spawnRock(2250, 350);
        spawnRock(2500, 200);
        spawnRock(2750, 440);
        spawnRock(3000, 300);
        spawnRock(3250, 180);
        spawnRock(3500, 380);
        spawnRock(3750, 260);
        spawnRock(4000, 420);
        spawnRock(4250, 200);
        spawnRock(4500, 340);
    }
}

// ボスの弾発射
function bossShoots(currentTime) {
    if (currentTime - boss.lastShootTime > BOSS_SHOOT_INTERVAL) {
        boss.lastShootTime = currentTime;
        
        // プレイヤーの位置を狙う
        const dx = player.x - (boss.x + boss.width / 2);
        const dy = player.y - (boss.y + boss.height / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            // 中央の弾（プレイヤーを狙う）
            bossBullets.push({
                x: boss.x + boss.width / 2,
                y: boss.y + boss.height / 2,
                radius: BOSS_BULLET_RADIUS,
                vx: (dx / distance) * BOSS_BULLET_SPEED,
                vy: (dy / distance) * BOSS_BULLET_SPEED
            });
            
            // 左上の弾（分散）
            const angle1 = Math.atan2(dy, dx) - 0.3; // 17度上
            bossBullets.push({
                x: boss.x + boss.width / 2,
                y: boss.y + boss.height / 2,
                radius: BOSS_BULLET_RADIUS,
                vx: Math.cos(angle1) * BOSS_BULLET_SPEED,
                vy: Math.sin(angle1) * BOSS_BULLET_SPEED
            });
            
            // 左下の弾（分散）
            const angle2 = Math.atan2(dy, dx) + 0.3; // 17度下
            bossBullets.push({
                x: boss.x + boss.width / 2,
                y: boss.y + boss.height / 2,
                radius: BOSS_BULLET_RADIUS,
                vx: Math.cos(angle2) * BOSS_BULLET_SPEED,
                vy: Math.sin(angle2) * BOSS_BULLET_SPEED
            });
        }
    }
}

// 円同士の当たり判定
function circleCollision(obj1, obj2) {
    const dx = obj1.x - obj2.x;
    const dy = obj1.y - obj2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < (obj1.radius + obj2.radius);
}

// 円と矩形の当たり判定
function circleRectCollision(circle, rect) {
    // 矩形の最も近い点を見つける
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
    
    // その点と円の中心の距離を計算
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    return distance < circle.radius;
}

// プレイヤー更新
function updatePlayer() {
    // 加速度計算（サイズに応じた減衰）
    const effectiveAcceleration = BASE_ACCELERATION / (player.radius / 10);
    
    // 矢印キーで移動
    if (keys['ArrowLeft']) player.vx -= effectiveAcceleration;
    if (keys['ArrowRight']) player.vx += effectiveAcceleration;
    if (keys['ArrowUp']) player.vy -= effectiveAcceleration;
    if (keys['ArrowDown']) player.vy += effectiveAcceleration;
    
    // 摩擦適用
    player.vx *= FRICTION;
    player.vy *= FRICTION;
    
    // 位置更新
    player.x += player.vx;
    player.y += player.vy;
    
    // 画面端での制限
    if (player.x - player.radius < 0) {
        player.x = player.radius;
        player.vx = 0;
    }
    if (player.x + player.radius > stageWidth) {
        player.x = stageWidth - player.radius;
        player.vx = 0;
    }
    if (player.y - player.radius < 0) {
        player.y = player.radius;
        player.vy = 0;
    }
    if (player.y + player.radius > canvas.height) {
        player.y = canvas.height - player.radius;
        player.vy = 0;
    }
    
    // カメラ更新（プレイヤーを追従）
    cameraX = Math.max(0, Math.min(player.x - canvas.width / 3, stageWidth - canvas.width));
    
    // 雪の粒子との衝突判定
    snowParticles = snowParticles.filter(snow => {
        if (circleCollision(player, snow)) {
            // 雪を食べてサイズアップ
            player.radius += 1;
            return false; // 削除
        }
        return true;
    });
    
    // 岩との衝突判定
    rocks.forEach(rock => {
        if (circleCollision(player, rock)) {
            // プレイヤーがダメージを受ける（サイズが小さくなる）
            player.radius = Math.max(INITIAL_RADIUS, player.radius - 10);
            
            // プレイヤーを少し後退させる
            player.x -= 50;
            player.vx = -player.vx * 0.5;
            player.vy = -player.vy * 0.5;
            
            // 効果音を再生
            if (!isBGMMuted) {
                shotSound.currentTime = 0;
                shotSound.play().catch(err => console.log('効果音の再生に失敗しました:', err));
            }
        }
    });
    
    // ボスとの衝突判定
    if (circleRectCollision(player, boss) && player.radius > INITIAL_RADIUS) {
        // ダメージを与える（半径に応じたダメージ）
        boss.hp -= player.radius * 3.0;
        
        // プレイヤーをスタート位置に戻す
        player.x = 100;
        player.y = canvas.height / 2;
        player.vx = 0;
        player.vy = 0;
        player.radius = INITIAL_RADIUS;
        cameraX = 0;
        
        // 効果音を再生
        if (!isBGMMuted) {
            punchSound.currentTime = 0;
            punchSound.play().catch(err => console.log('効果音の再生に失敗しました:', err));
        }
        
        // HPが0以下になったらステージクリア
        if (boss.hp <= 0) {
            boss.hp = 0;
            if (currentStage < 5) {
                gameState = 'stageClear';
            } else {
                gameState = 'gameClear';
            }
        }
    }
}

// ボスの弾更新
function updateBossBullets() {
    bossBullets.forEach((bullet, index) => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        
        // プレイヤーとの衝突判定
        if (circleCollision(bullet, player)) {
            // プレイヤーがダメージを受ける（サイズが小さくなる）
            player.radius = Math.max(INITIAL_RADIUS, player.radius - 5);
            bossBullets.splice(index, 1);
        }
        
        // 画面外に出たら削除
        if (bullet.x < -50 || bullet.x > stageWidth + 50 ||
            bullet.y < -50 || bullet.y > canvas.height + 50) {
            bossBullets.splice(index, 1);
        }
    });
}

// 描画処理
function draw() {
    // 背景クリア
    ctx.fillStyle = '#F0F8FF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // カメラ変換を適用
    ctx.save();
    ctx.translate(-cameraX, 0);
    
    // 雪の粒子描画
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CCCCCC';
    ctx.lineWidth = 1;
    snowParticles.forEach(snow => {
        ctx.beginPath();
        ctx.arc(snow.x, snow.y, snow.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });
    
    // 岩描画
    ctx.fillStyle = '#696969';
    ctx.strokeStyle = '#404040';
    ctx.lineWidth = 3;
    rocks.forEach(rock => {
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 岩の模様
        ctx.fillStyle = '#505050';
        ctx.beginPath();
        ctx.arc(rock.x - 10, rock.y - 8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rock.x + 8, rock.y + 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#696969';
    });
    
    // ボス描画
    if (boss.image && boss.image.complete) {
        // 画像が読み込まれている場合は画像を描画
        ctx.drawImage(boss.image, boss.x, boss.y, boss.width, boss.height);
    } else {
        // 画像が読み込まれていない場合はフォールバック描画
        ctx.fillStyle = '#8B4513';
        ctx.strokeStyle = '#5C2E0F';
        ctx.lineWidth = 3;
        ctx.fillRect(boss.x, boss.y, boss.width, boss.height);
        ctx.strokeRect(boss.x, boss.y, boss.width, boss.height);
        
        // ボスの顔（目と口）
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(boss.x + 30, boss.y + 40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(boss.x + 70, boss.y + 40, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(boss.x + 30, boss.y + 40, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(boss.x + 70, boss.y + 40, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // HPゲージ
    const hpBarWidth = boss.width;
    const hpBarHeight = 10;
    const hpBarX = boss.x;
    const hpBarY = boss.y - 20;
    
    // HPゲージ背景
    ctx.fillStyle = '#333333';
    ctx.fillRect(hpBarX, hpBarY, hpBarWidth, hpBarHeight);
    
    // HPゲージ（現在値）
    const hpPercentage = boss.hp / boss.maxHp;
    ctx.fillStyle = hpPercentage > 0.5 ? '#00FF00' : hpPercentage > 0.25 ? '#FFFF00' : '#FF0000';
    ctx.fillRect(hpBarX, hpBarY, hpBarWidth * hpPercentage, hpBarHeight);
    
    // HP数値
    ctx.fillStyle = '#000000';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.max(0, Math.floor(boss.hp))} / ${boss.maxHp}`, boss.x + boss.width / 2, hpBarY - 5);
    
    // プレイヤー描画
    // 雪を集めたら白色、初期状態は薄い灰色
    ctx.fillStyle = player.radius > INITIAL_RADIUS ? '#FFFFFF' : '#D3D3D3';
    ctx.strokeStyle = '#2C5F8D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // ボスの弾描画
    ctx.fillStyle = '#ADD8E6';
    ctx.strokeStyle = '#4682B4';
    ctx.lineWidth = 2;
    bossBullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });
    
    // カメラ変換を戻す
    ctx.restore();
    
    // UI描画（カメラの影響を受けない）
    // BGMボタン描画（全画面共通）
    const buttonX = canvas.width - 100;
    const buttonY = 10;
    const buttonWidth = 90;
    const buttonHeight = 30;
    
    // ボタン背景
    ctx.fillStyle = isBGMMuted ? '#8B0000' : '#228B22';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
    ctx.strokeRect(buttonX, buttonY, buttonWidth, buttonHeight);
    
    // ボタンテキスト
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBGMMuted ? 'BGM: OFF' : 'BGM: ON', buttonX + buttonWidth / 2, buttonY + buttonHeight / 2);
    
    // ステージ表示
    if (gameState === 'playing') {
        ctx.fillStyle = '#2C5F8D';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`Stage ${currentStage}`, 10, 30);
    }
    
    // メニュー画面
    if (gameState === 'menu') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('雪玉サバイバル', canvas.width / 2, 40);
        
        // 世界観
        ctx.font = '18px Arial';
        ctx.fillStyle = '#FFFFCC';
        ctx.textAlign = 'left';
        const storyX = 80;
        let storyY = 120;
        ctx.fillText('「世界観」', storyX, storyY);
        ctx.font = '14px Arial';
        ctx.fillStyle = '#FFFFFF';
        storyY += 30;
        ctx.fillText('雪降る冬の大地で、雪玉が生命を吹き込まれた。', storyX, storyY);
        storyY += 20;
        ctx.fillText('彼は雪を集めて成長し、大地を脂かす魔物を', storyX, storyY);
        storyY += 20;
        ctx.fillText('倒すための旅に出る。障害物と敵の攻撃をかわし、', storyX, storyY);
        storyY += 20;
        ctx.fillText('大きく成長して魔物を倒せ！', storyX, storyY);
        
        // ゲーム説明
        storyY += 40;
        ctx.font = '18px Arial';
        ctx.fillStyle = '#FFFFCC';
        ctx.textAlign = 'left';
        ctx.fillText('「遊び方」', storyX, storyY);
        ctx.font = '14px Arial';
        ctx.fillStyle = '#FFFFFF';
        storyY += 30;
        ctx.fillText('■ 矢印キーで移動（慣性システム）', storyX, storyY);
        storyY += 25;
        ctx.fillText('■ 雪を集めて雪玉を大きくする', storyX, storyY);
        storyY += 25;
        ctx.fillText('■ 大きくなったらボスに体当たり！', storyX, storyY);
        storyY += 25;
        ctx.fillText('■ 岩にぶつかるとサイズが減る', storyX, storyY);
        storyY += 25;
        ctx.fillText('■ 敵の弾を避けながら進もう', storyX, storyY);
        storyY += 25;
        ctx.fillText('■ 全5ステージをクリアしよう！', storyX, storyY);
        
        // スタートボタン
        ctx.font = 'bold 28px Arial';
        ctx.fillStyle = '#FFD700';
        ctx.textAlign = 'center';
        ctx.fillText('▶ スペースキーでスタート ◀', canvas.width / 2, canvas.height - 50);
    }
    
    // ステージクリア表示
    if (gameState === 'stageClear') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('STAGE CLEAR!', canvas.width / 2, canvas.height / 2 - 30);
        
        ctx.font = '24px Arial';
        ctx.fillText('スペースキーで次のステージへ', canvas.width / 2, canvas.height / 2 + 30);
    }
    
    // ゲームクリア表示
    if (gameState === 'gameClear') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GAME CLEAR!', canvas.width / 2, canvas.height / 2);
        
        ctx.font = '24px Arial';
        ctx.fillText('おめでとうございます！', canvas.width / 2, canvas.height / 2 + 50);
    }
}

// メインゲームループ
let lastTime = 0;
function gameLoop(currentTime) {
    if (gameState === 'playing') {
        updatePlayer();
        updateBossBullets();
        
        // ボスの攻撃
        bossShoots(currentTime);
        
        // 雪の粒子を定期的に生成
        if (Math.random() < 0.08 && snowParticles.length < 50) {
            spawnSnowParticle();
        }
    }
    
    draw();
    requestAnimationFrame(gameLoop);
}

// ゲーム初期化
function init() {
    // メニュー画面から開始
    gameState = 'menu';
    
    // ゲームループ開始
    requestAnimationFrame(gameLoop);
}

// ゲーム開始
init();
