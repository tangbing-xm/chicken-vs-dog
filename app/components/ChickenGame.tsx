"use client";
import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * ==========================================
 * 配置与常量 (Game Constants)
 * ==========================================
 */
const TILE_SIZE = 32;
const COLS = 18;
const ROWS = 12;
const CANVAS_WIDTH = COLS * TILE_SIZE;
const CANVAS_HEIGHT = ROWS * TILE_SIZE;

// 调色板
const PALETTE = {
  GRASS_BASE: '#5fcde4',
  GRASS_1: '#6daa2c',
  GRASS_2: '#5d9b25',
  DIRT: '#d9a066',
  ROCK_LIGHT: '#b4b4b4',
  ROCK_DARK: '#757575',
  WOOD_LIGHT: '#d27d2c',
  WOOD_DARK: '#854c30',
  CHICKEN_WHITE: '#ffffff',
  CHICKEN_RED: '#ff0044',
  CHICKEN_BEAK: '#ffcc00',
  DOG_ORANGE: '#ff7b00',
  DOG_DARK: '#b55000',
  SHADOW: 'rgba(0, 0, 0, 0.3)',
  VISION_CLEAR: 'rgba(255, 255, 255, 0.1)',
  VISION_ALERT: 'rgba(255, 255, 0, 0.3)',
  VISION_CHASE: 'rgba(255, 0, 0, 0.4)',
};

const TILE = {
  GRASS: 0,
  WALL: 1,
  ROCK: 2,
  COOP: 9,
};

// 地图数据
const LEVEL_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 1],
  [1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 1],
  [1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

/**
 * ==========================================
 * 音效系统
 * ==========================================
 */
const audioCtxRef = { current: null as AudioContext | null };

const initAudio = () => {
  if (!audioCtxRef.current) {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    audioCtxRef.current = new AudioContext();
  }
  if (audioCtxRef.current.state === 'suspended') {
    audioCtxRef.current.resume();
  }
};

const playSound = (type: 'STEP' | 'BARK' | 'ALERT' | 'WIN' | 'LOSE' | 'SHOUT') => {
  if (!audioCtxRef.current) return;
  const ctx = audioCtxRef.current;
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  const now = ctx.currentTime;

  switch (type) {
    case 'STEP':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
      break;
    case 'SHOUT':
      osc.type = 'square';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(800, now + 0.1);
      osc.frequency.linearRampToValueAtTime(400, now + 0.3);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
      break;
    case 'ALERT':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
      break;
    case 'BARK':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.2);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
      break;
    case 'WIN':
      osc.type = 'square';
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.1, now + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
        o.start(now + i * 0.1);
        o.stop(now + i * 0.1 + 0.3);
      });
      break;
    case 'LOSE':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.5);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.linearRampToValueAtTime(0, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
      break;
  }
};

/**
 * ==========================================
 * 主组件 (Main Component)
 * ==========================================
 */
export default function ChickenVsDogGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // 游戏状态
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAME_OVER' | 'WIN'>('MENU');
  const [displayText, setDisplayText] = useState(""); 
  const targetTextRef = useRef("点击屏幕开始");

  // 关键修复：使用 Ref 存储当前的动画帧 ID，确保可以彻底取消
  const requestIdRef = useRef<number>(0);

  // 触摸控制状态 (虚拟摇杆)
  const touchStartRef = useRef<{x: number, y: number} | null>(null);
  const touchCurrentRef = useRef<{x: number, y: number} | null>(null);
  const [touchVisual, setTouchVisual] = useState<{x: number, y: number, type: 'MOVE' | 'ACTION'} | null>(null);

  // 粒子与震动
  const particlesRef = useRef<{x: number, y: number, vx: number, vy: number, life: number, color: string}[]>([]);
  const shakeRef = useRef(0);

  // 实体状态
  const playerPos = useRef({ 
    x: 2 * TILE_SIZE, y: 10 * TILE_SIZE, 
    vx: 0, vy: 0, speed: 2.5, size: 20,
    frame: 0, dir: 1
  });
  const dogPos = useRef({ 
    x: 14 * TILE_SIZE, y: 3 * TILE_SIZE, 
    vx: 0, vy: 0, speed: 2.8, 
    state: 'SLEEP', alertTimer: 0, 
    startX: 14 * TILE_SIZE, startY: 3 * TILE_SIZE,
    frame: 0, dir: -1
  });
  
  const keys = useRef<{ [key: string]: boolean }>({});

  const triggerShake = (amount: number) => { shakeRef.current = amount; };
  const spawnParticles = (x: number, y: number, count: number, color: string) => {
    for(let i=0; i<count; i++) {
      particlesRef.current.push({
        x, y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 1.0, color
      });
    }
  };

  // 视线与碰撞
  const checkLineOfSight = (x1: number, y1: number, x2: number, y2: number) => {
    const dist = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    const steps = Math.ceil(dist / (TILE_SIZE / 4));
    const dx = (x2 - x1) / steps;
    const dy = (y2 - y1) / steps;
    for (let i = 0; i < steps; i++) {
      const checkX = x1 + dx * i;
      const checkY = y1 + dy * i;
      const col = Math.floor(checkX / TILE_SIZE);
      const row = Math.floor(checkY / TILE_SIZE);
      if (LEVEL_MAP[row] && (LEVEL_MAP[row][col] === TILE.WALL || LEVEL_MAP[row][col] === TILE.ROCK)) return false;
    }
    return true;
  };

  const checkCollision = (newX: number, newY: number, size: number) => {
    const points = [ { x: newX + 4, y: newY + 4 }, { x: newX + size - 4, y: newY + 4 }, { x: newX + 4, y: newY + size - 4 }, { x: newX + size - 4, y: newY + size - 4 } ];
    for (let p of points) {
      const col = Math.floor(p.x / TILE_SIZE);
      const row = Math.floor(p.y / TILE_SIZE);
      if (LEVEL_MAP[row] && (LEVEL_MAP[row][col] === TILE.WALL || LEVEL_MAP[row][col] === TILE.ROCK)) return true;
    }
    return false;
  };

  // 游戏主循环
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const time = Date.now();
    
    let moveX = 0;
    let moveY = 0;

    // --- Update ---
    if (gameState === 'PLAYING') {
        // 键盘控制
        if (keys.current['ArrowUp'] || keys.current['w']) moveY = -1;
        if (keys.current['ArrowDown'] || keys.current['s']) moveY = 1;
        if (keys.current['ArrowLeft'] || keys.current['a']) { moveX = -1; playerPos.current.dir = -1; }
        if (keys.current['ArrowRight'] || keys.current['d']) { moveX = 1; playerPos.current.dir = 1; }

        // 触摸控制 (虚拟摇杆逻辑)
        if (touchStartRef.current && touchCurrentRef.current) {
            const dx = touchCurrentRef.current.x - touchStartRef.current.x;
            const dy = touchCurrentRef.current.y - touchStartRef.current.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist > 10) { // 死区
                moveX = dx / dist;
                moveY = dy / dist;
                if (Math.abs(dx) > Math.abs(dy)) {
                     playerPos.current.dir = dx > 0 ? 1 : -1;
                }
            }
        }

        if (moveX !== 0 || moveY !== 0) {
            const length = Math.sqrt(moveX * moveX + moveY * moveY);
            moveX /= length;
            moveY /= length;
            if (time % 200 < 20 && Math.random() > 0.5) playSound('STEP');
            playerPos.current.frame += 0.2;
            if (Math.random() > 0.8) spawnParticles(playerPos.current.x + 10, playerPos.current.y + 20, 1, '#fff');
        } else {
            playerPos.current.frame = 0;
        }

        const nextPx = playerPos.current.x + moveX * playerPos.current.speed;
        const nextPy = playerPos.current.y + moveY * playerPos.current.speed;
        if (!checkCollision(nextPx, playerPos.current.y, playerPos.current.size)) playerPos.current.x = nextPx;
        if (!checkCollision(playerPos.current.x, nextPy, playerPos.current.size)) playerPos.current.y = nextPy;

        // 嘲讽 (键盘 Space 或 触摸右侧点击)
        if (keys.current[' ']) {
             const dist = Math.sqrt(Math.pow(playerPos.current.x - dogPos.current.x, 2) + Math.pow(playerPos.current.y - dogPos.current.y, 2));
             if (dist < 300 && dogPos.current.state !== 'CHASE') {
                playSound('ALERT');
                triggerShake(5);
                dogPos.current.state = 'CHASE';
                dogPos.current.alertTimer = 60;
             }
             spawnParticles(playerPos.current.x + 10, playerPos.current.y, 3, '#fff');
        }

        // Dog Logic (unchanged mainly)
        const dog = dogPos.current;
        const distToPlayer = Math.sqrt(Math.pow(dog.x - playerPos.current.x, 2) + Math.pow(dog.y - playerPos.current.y, 2));
        const hasLOS = checkLineOfSight(dog.x + 14, dog.y + 14, playerPos.current.x + 10, playerPos.current.y + 10);

        if (dog.state === 'SLEEP') {
            if (distToPlayer < 120 && hasLOS) {
                playSound('BARK');
                dog.state = 'CHASE';
                dog.alertTimer = 60;
                triggerShake(3);
            }
        } else if (dog.state === 'CHASE') {
            const dx = playerPos.current.x - dog.x;
            const dy = playerPos.current.y - dog.y;
            const angle = Math.atan2(dy, dx);
            const dogVx = Math.cos(angle) * dog.speed;
            const dogVy = Math.sin(angle) * dog.speed;
            if (dx > 0) dog.dir = 1; else dog.dir = -1;
            dog.frame += 0.2;
            if (!checkCollision(dog.x + dogVx, dog.y, 24)) dog.x += dogVx;
            if (!checkCollision(dog.x, dog.y + dogVy, 24)) dog.y += dogVy;
            if (Math.random() > 0.9) spawnParticles(dog.x + 14, dog.y + 28, 1, PALETTE.DIRT);
            if (distToPlayer > 380 && !hasLOS) dog.state = 'RETURN';
        } else if (dog.state === 'RETURN') {
             const dx = dog.startX - dog.x;
             const dy = dog.startY - dog.y;
             const distToHome = Math.sqrt(dx*dx + dy*dy);
             if (dx > 0) dog.dir = 1; else dog.dir = -1;
             dog.frame += 0.1;
             if (distToHome < 5) dog.state = 'SLEEP';
             else {
                  const angle = Math.atan2(dy, dx);
                  const vx = Math.cos(angle) * (dog.speed * 0.5);
                  const vy = Math.sin(angle) * (dog.speed * 0.5);
                  if (!checkCollision(dog.x + vx, dog.y, 24)) dog.x += vx;
                  if (!checkCollision(dog.x, dog.y + vy, 24)) dog.y += vy;
             }
        }

        const pCol = Math.floor((playerPos.current.x + 10) / TILE_SIZE);
        const pRow = Math.floor((playerPos.current.y + 10) / TILE_SIZE);
        if (LEVEL_MAP[pRow] && LEVEL_MAP[pRow][pCol] === TILE.COOP) {
            setGameState('WIN');
            playSound('WIN');
            targetTextRef.current = "菜鸡侥幸取胜";
            setDisplayText("");
        }
        if (distToPlayer < 18) {
            setGameState('GAME_OVER');
            playSound('LOSE');
            triggerShake(20);
            targetTextRef.current = "菜鸡卒";
            setDisplayText("");
        }
    }

    // Logic & Physics Update
    if (shakeRef.current > 0) shakeRef.current *= 0.9;
    if (shakeRef.current < 0.5) shakeRef.current = 0;
    particlesRef.current.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.05; });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // --- Render ---
    const shakeX = (Math.random() - 0.5) * shakeRef.current;
    const shakeY = (Math.random() - 0.5) * shakeRef.current;
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Clear
    ctx.fillStyle = PALETTE.GRASS_1;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Map
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = LEVEL_MAP[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        if ((r+c)%2===0) { ctx.fillStyle = PALETTE.GRASS_2; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE); }
        if (tile === TILE.GRASS && (x*y + x)%7 === 0) { ctx.fillStyle = PALETTE.GRASS_1; ctx.fillRect(x + 10, y + 10, 4, 4); }
        if (tile === TILE.WALL) {
            ctx.fillStyle = PALETTE.WOOD_DARK; ctx.fillRect(x + 8, y + 4, 6, 24); ctx.fillRect(x + 20, y + 4, 6, 24);
            ctx.fillStyle = PALETTE.WOOD_LIGHT; ctx.fillRect(x, y + 8, 32, 4); ctx.fillRect(x, y + 20, 32, 4);
        } else if (tile === TILE.ROCK) {
            ctx.fillStyle = PALETTE.SHADOW; ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = PALETTE.ROCK_LIGHT; ctx.beginPath(); ctx.arc(x + 16, y + 16, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'white'; ctx.fillRect(x + 10, y + 10, 4, 4);
            ctx.fillStyle = PALETTE.ROCK_DARK; ctx.fillRect(x + 20, y + 20, 4, 4);
        } else if (tile === TILE.COOP) {
             ctx.fillStyle = PALETTE.SHADOW; ctx.fillRect(x+2, y+10, 30, 25);
             ctx.fillStyle = PALETTE.CHICKEN_RED; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x + 16, y - 5); ctx.lineTo(x + 32, y + 10); ctx.lineTo(x + 32, y + 32); ctx.lineTo(x, y + 32); ctx.fill();
             ctx.fillStyle = '#330000'; ctx.beginPath(); ctx.arc(x + 16, y + 32, 8, Math.PI, 0); ctx.fill();
        }
      }
    }

    // Vision Cone
    const d = dogPos.current;
    if (d.state !== 'SLEEP' || (Date.now() % 2000 < 1000)) {
        ctx.save(); ctx.translate(d.x + 14, d.y + 14);
        let viewAngle = d.state === 'CHASE' ? Math.atan2(playerPos.current.y - d.y, playerPos.current.x - d.x) : (Date.now() / 1000);
        ctx.rotate(viewAngle);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 100, -Math.PI / 6, Math.PI / 6); ctx.closePath();
        if (d.state === 'CHASE') ctx.fillStyle = PALETTE.VISION_CHASE; else if (d.state === 'SLEEP') ctx.fillStyle = PALETTE.VISION_CLEAR; else ctx.fillStyle = PALETTE.VISION_ALERT;
        ctx.fill(); ctx.restore();
    }

    // Particles
    particlesRef.current.forEach(p => { ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); });
    ctx.globalAlpha = 1.0;

    // Player
    const p = playerPos.current;
    const pBounce = Math.sin(time / 100) * 2;
    ctx.fillStyle = PALETTE.SHADOW; ctx.beginPath(); ctx.ellipse(p.x + 10, p.y + 18, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(p.x + 10, p.y + 10 + pBounce);
    if (p.dir === -1) ctx.scale(-1, 1);
    ctx.fillStyle = PALETTE.CHICKEN_WHITE; ctx.fillRect(-8, -8, 16, 16); 
    ctx.fillStyle = PALETTE.CHICKEN_RED; ctx.fillRect(-2, -12, 4, 4); ctx.fillRect(0, -10, 6, 4);
    ctx.fillStyle = PALETTE.CHICKEN_BEAK; ctx.fillRect(6, -4, 4, 4);
    ctx.fillStyle = 'black'; ctx.fillRect(4, -6, 2, 2);
    // 绘制移动腿部
    if (gameState === 'PLAYING' && (moveX !== 0 || moveY !== 0)) { ctx.fillStyle = PALETTE.CHICKEN_BEAK; ctx.fillRect(-4, 8 + Math.sin(p.frame)*4, 2, 4); ctx.fillRect(2, 8 + Math.cos(p.frame)*4, 2, 4); }
    
    // 胜利手势 (Victory V Sign)
    if (gameState === 'WIN') {
        ctx.fillStyle = '#ffccaa'; // 皮肤色
        ctx.fillRect(0, -20, 6, 6); // 手掌
        ctx.fillRect(-2, -26, 2, 6); // 手指 V
        ctx.fillRect(6, -26, 2, 6);
    }
    
    ctx.restore();
    if (keys.current[' ']) { ctx.strokeStyle = 'white'; ctx.lineWidth = 2; const ringSize = (time % 500) / 10; ctx.beginPath(); ctx.arc(p.x + 10, p.y + 10, 20 + ringSize, 0, Math.PI * 2); ctx.stroke(); }

    // Dog
    const dBounce = Math.sin(time / 200) * 1;
    ctx.fillStyle = PALETTE.SHADOW; ctx.beginPath(); ctx.ellipse(d.x + 14, d.y + 26, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(d.x + 14, d.y + 14 + dBounce);
    if (d.dir === 1) ctx.scale(-1, 1);
    ctx.fillStyle = PALETTE.DOG_ORANGE; ctx.fillRect(-12, -8, 24, 16); 
    ctx.fillStyle = PALETTE.DOG_DARK; ctx.fillRect(-12, -12, 6, 6);
    ctx.fillStyle = '#fffbf0'; ctx.fillRect(-10, 0, 12, 8);
    ctx.fillStyle = 'black'; ctx.fillRect(-14, 0, 4, 4);
    if (d.state === 'SLEEP') { ctx.fillStyle = 'black'; ctx.fillRect(-8, -4, 4, 2); } else { ctx.fillStyle = 'black'; ctx.fillRect(-8, -4, 2, 2); ctx.fillRect(-10, -6, 6, 2); }
    ctx.restore();
    if (d.alertTimer > 0) { const scale = 1 + Math.sin(time / 50) * 0.2; ctx.save(); ctx.translate(d.x + 14, d.y - 20); ctx.scale(scale, scale); ctx.fillStyle = 'white'; ctx.strokeStyle = 'black'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-5, -10); ctx.lineTo(5, -10); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'red'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('!', -3, -15); ctx.restore(); }
    else if (d.state === 'SLEEP') { ctx.fillStyle = 'white'; ctx.font = '12px sans-serif'; ctx.fillText('Zzz', d.x + 24 + Math.sin(time/500)*5, d.y - 10 - (time%1000)/20); }

    ctx.restore();
    
    // 递归调用：存储 ID 到 Ref
    requestIdRef.current = requestAnimationFrame(gameLoop);
  }, [gameState]);

  // 打字机效果
  useEffect(() => { if (displayText.length < targetTextRef.current.length) { const t = setTimeout(() => setDisplayText(targetTextRef.current.slice(0, displayText.length + 1)), 30); return () => clearTimeout(t); } }, [displayText]);
  useEffect(() => { setDisplayText(""); }, [gameState]);
  
  // 关键修复：在 Effect 中启动循环，并在清理函数中通过 Ref 取消循环
  useEffect(() => { 
    requestIdRef.current = requestAnimationFrame(gameLoop); 
    return () => {
        cancelAnimationFrame(requestIdRef.current);
    };
  }, [gameLoop]);
  
  // 键盘事件
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.key] = true; if ((gameState === 'MENU' || gameState === 'GAME_OVER' || gameState === 'WIN') && e.key === ' ') { initAudio(); resetGame(); playSound('SHOUT'); } else if(e.key === ' ') playSound('SHOUT'); };
    const up = (e: KeyboardEvent) => { keys.current[e.key] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [gameState]);

  const resetGame = () => {
    // 取消当前可能存在的任何循环，双重保险
    cancelAnimationFrame(requestIdRef.current);
    
    playerPos.current = { x: 2 * TILE_SIZE, y: 10 * TILE_SIZE, vx: 0, vy: 0, speed: 2.5, size: 20, frame: 0, dir: 1 };
    dogPos.current = { x: 14 * TILE_SIZE, y: 3 * TILE_SIZE, vx: 0, vy: 0, speed: 2.9, state: 'SLEEP', alertTimer: 0, startX: 14 * TILE_SIZE, startY: 3 * TILE_SIZE, frame: 0, dir: -1 };
    setGameState('PLAYING');
    targetTextRef.current = "任务：引开狗，进鸡窝！";
    setDisplayText("");
    particlesRef.current = [];
    shakeRef.current = 0;
  };

  // Touch Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
      e.preventDefault(); // 阻止滚动
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if(!rect) return;
      
      const x = touch.clientX - rect.left;
      const y = touch.clientY - rect.top;

      if (gameState !== 'PLAYING') {
          initAudio(); resetGame(); playSound('SHOUT');
          return;
      }

      // 简单的左右屏判定
      if (x < rect.width / 2) {
          // 左屏：移动
          touchStartRef.current = { x, y };
          touchCurrentRef.current = { x, y };
          setTouchVisual({ x: touch.clientX, y: touch.clientY, type: 'MOVE' });
      } else {
          // 右屏：动作
          keys.current[' '] = true;
          setTouchVisual({ x: touch.clientX, y: touch.clientY, type: 'ACTION' });
          playSound('SHOUT');
          setTimeout(() => keys.current[' '] = false, 200);
      }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      // 只有在左侧摇杆模式下才更新
      if (touchStartRef.current) {
          const rect = canvasRef.current?.getBoundingClientRect();
          if(rect) {
              touchCurrentRef.current = { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
              // 更新视觉指示器的位置
              if (touchVisual?.type === 'MOVE') {
                  setTouchVisual({ ...touchVisual, x: touch.clientX, y: touch.clientY });
              }
          }
      }
  };

  const handleTouchEnd = () => {
      touchStartRef.current = null;
      touchCurrentRef.current = null;
      keys.current[' '] = false;
      setTouchVisual(null);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black p-2 font-mono select-none overflow-hidden touch-none">
      
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        .pixel-font { font-family: 'Press Start 2P', cursive; }
      `}</style>

      {/* 游戏容器 */}
      <div 
        className="relative shadow-2xl rounded-lg overflow-hidden border-4 border-gray-800"
        style={{ maxWidth: '100%', maxHeight: '90vh', aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="block w-full h-full bg-[#5fcde4]"
            style={{ imageRendering: 'pixelated' }}
          />
          
          {/* CRT Scanline Effect */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] pointer-events-none bg-[length:100%_4px]"></div>

          {/* UI Text Layer */}
          <div className="absolute bottom-4 left-0 w-full text-center pointer-events-none">
              <p className="text-white text-xs md:text-sm pixel-font drop-shadow-md px-2 bg-black/50 inline-block rounded">
                  {displayText}<span className="animate-pulse">_</span>
              </p>
          </div>

          {/* Menu Overlay */}
          {gameState !== 'PLAYING' && (
             <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-30 backdrop-blur-sm">
                <h1 className="text-yellow-400 text-xl md:text-3xl pixel-font mb-4 text-center leading-normal">
                    {gameState === 'WIN' ? '菜鸡侥幸取胜' : (gameState === 'GAME_OVER' ? '菜鸡卒' : 'CHICKEN VS DOG')}
                </h1>
                <p className="text-gray-300 text-[10px] md:text-xs pixel-font mb-8 animate-pulse">
                    {gameState === 'WIN' ? 'MISSION COMPLETE!' : (gameState === 'GAME_OVER' ? 'GAME OVER' : 'TAP TO START')}
                </p>
             </div>
          )}

          {/* 触摸反馈指示器 (Visual Feedback) */}
          {touchVisual && (
              <div 
                className="fixed w-16 h-16 rounded-full border-2 border-white/50 bg-white/20 pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-50"
                style={{ left: touchVisual.x, top: touchVisual.y }}
              >
                  {touchVisual.type === 'ACTION' && <div className="w-full h-full bg-red-500/50 rounded-full animate-ping"></div>}
              </div>
          )}
      </div>

      <div className="mt-4 text-gray-500 text-[10px] text-center pixel-font max-w-md">
        <span className="hidden md:inline">[PC] ARROW KEYS / SPACE</span>
        <span className="md:hidden">左半屏拖动移动 · 右半屏点击吼叫</span>
      </div>
    </div>
  );
}