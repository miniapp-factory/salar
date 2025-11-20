'use client';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Share } from '@/components/share';
import { url } from '@/lib/metadata';

const GRID_SIZE = 4;
const START_TILES = 2;

function randomTile() {
  return Math.random() < 0.9 ? 2 : 4;
}

function emptyPositions(grid: number[][]): [number, number][] {
  const positions: [number, number][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c]) positions.push([r, c]);
    }
  }
  return positions;
}

export function Game2048() {
  const [grid, setGrid] = useState(() => {
    const g = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    for (let i = 0; i < START_TILES; i++) {
      const empties = emptyPositions(g);
      const [r, c] = empties[Math.floor(Math.random() * empties.length)];
      g[r][c] = randomTile();
    }
    return g;
  });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);

  const addRandomTile = (g) => {
    const empties = emptyPositions(g);
    if (empties.length === 0) return g;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    g[r][c] = randomTile();
    return g;
  }, []);

  const move = (dir) => {
    if (gameOver) return;
    let moved = false;
    let newGrid = grid.map(row => [...row]);

    const slide = (line) => {
      const filtered = line.filter(v => v !== 0);
      const merged = [];
      let i = 0;
      while (i < filtered.length) {
        if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
          merged.push(filtered[i] * 2);
          setScore(score => score + filtered[i] * 2);
          i += 2;
        } else {
          merged.push(filtered[i]);
          i += 1;
        }
      }
      while (merged.length < GRID_SIZE) merged.push(0);
      return merged;
    };

    const rotate = (g, times) => {
      let res = g;
      for (let t = 0; t < times; t++) {
        const newG = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            newG[c][GRID_SIZE - 1 - r] = res[r][c];
          }
        }
        res = newG;
      }
      return res;
    };

    let rotated = newGrid;
    let times = 0;
    if (dir === 'up') times = 1;
    else if (dir === 'right') times = 2;
    else if (dir === 'down') times = 3;
    rotated = rotate(rotated, times);

    for (let r = 0; r < GRID_SIZE; r++) {
      const line = rotated[r];
      const newLine = slide(line);
      if (!moved && JSON.stringify(line) !== JSON.stringify(newLine)) moved = true;
      rotated[r] = newLine;
    }

    rotated = rotate(rotated, (4 - times) % 4);

    if (!moved) return;

    setGrid(rotated);
    setGrid(prev => addRandomTile(rotated));

    if (rotated.flat().includes(2048)) setWon(true);
    if (!emptyPositions(rotated).length && !rotated.flat().some((v, idx, arr) => {
      const r = Math.floor(idx / GRID_SIZE);
      const c = idx % GRID_SIZE;
      return (c < GRID_SIZE - 1 && arr[r * GRID_SIZE + c] === arr[r * GRID_SIZE + c + 1]) ||
             (r < GRID_SIZE - 1 && arr[r * GRID_SIZE + c] === arr[(r + 1) * GRID_SIZE + c]);
    })) setGameOver(true);
  };

  const handleKey = useCallback((e) => {
    if (e.key === 'ArrowUp') move('up');
    else if (e.key === 'ArrowRight') move('right');
    else if (e.key === 'ArrowDown') move('down');
    else if (e.key === 'ArrowLeft') move('left');
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [grid, gameOver]);

  const resetGame = () => {
    const g = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    for (let i = 0; i < START_TILES; i++) {
      const empties = emptyPositions(g);
      const [r, c] = empties[Math.floor(Math.random() * empties.length)];
      g[r][c] = randomTile();
    }
    setGrid(g);
    setScore(0);
    setGameOver(false);
    setWon(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="grid grid-cols-4 gap-2">
        {grid.flat().map((v, idx) => (
          <div key={idx} className="w-16 h-16 flex items-center justify-center bg-muted rounded">
            {v ? <span className="text-2xl font-bold">{v}</span> : null}
          </div>
        ))}
      </div>
      <div className="flex gap-4">
        <Button onClick={() => move('up')}>↑</Button>
        <Button onClick={() => move('left')}>←</Button>
        <Button onClick={() => move('right')}>→</Button>
        <Button onClick={() => move('down')}>↓</Button>
      </div>
      <div className="text-xl">Score: {score}</div>
      {gameOver && (
        <div className="flex flex-col items-center gap-2">
          <div className="text-2xl font-bold">{won ? 'You Win!' : 'Game Over'}</div>
          <Share text={`I scored ${score} in 2048! ${url}`} />
          <Button onClick={resetGame}>Restart</Button>
        </div>
      )}
    </div>
  );
}
