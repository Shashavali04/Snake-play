/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, AlertCircle } from 'lucide-react';

// --- CONFIGURATION ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'Neon Dreams (AI Gen #1)', artist: 'SynthCore', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Cyber Pulse (AI Gen #2)', artist: 'NeuroNet', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Matrix Runner (AI Gen #3)', artist: 'Ghost in code', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

export default function App() {
  // --- SNAKE GAME STATE ---
  const [snake, setSnake] = useState<{ x: number, y: number }[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<{ x: number, y: number }>(INITIAL_DIRECTION);
  const [nextDirection, setNextDirection] = useState<{ x: number, y: number }>(INITIAL_DIRECTION);
  const [food, setFood] = useState<{ x: number, y: number }>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [isGamePaused, setIsGamePaused] = useState<boolean>(false);
  
  // --- MUSIC PLAYER STATE ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- AUDIO LOGIC ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const skipBackward = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    skipForward();
  };

  // --- GAME LOGIC ---
  const generateFood = useCallback(() => {
    let newFood;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line
      isOccupied = snake.some(segment => segment.x === newFood!.x && segment.y === newFood!.y);
    }
    return newFood!;
  }, [snake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setNextDirection(INITIAL_DIRECTION);
    setFood(generateFood());
    setGameOver(false);
    setScore(0);
    setIsGamePaused(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && gameOver) {
        resetGame();
        return;
      }
      
      if (e.key === 'p' || e.key === 'P') {
        setIsGamePaused(prev => !prev);
        return;
      }

      if (isGamePaused || gameOver) return;

      const { x: dx, y: dy } = direction;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (dy !== 1) setNextDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (dy !== -1) setNextDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (dx !== 1) setNextDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (dx !== -1) setNextDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameOver, isGamePaused]);

  useEffect(() => {
    if (gameOver || isGamePaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + nextDirection.x,
          y: head.y + nextDirection.y
        };

        // Check wall collision
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood());
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        setDirection(nextDirection); // lock in direction
        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - (score * 2)); // Speed up as score increases
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [nextDirection, food, gameOver, isGamePaused, score, generateFood]);

  // Initial food spawn
  useEffect(() => {
    setFood(generateFood());
    // eslint-disable-next-line
  }, []);

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-mono flex flex-col items-center justify-center p-4 selection:bg-fuchsia-500/30">
      
      {/* HEADER */}
      <header className="mb-8 text-center space-y-2">
        <h1 className="text-4xl md:text-6xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 drop-shadow-[0_0_15px_rgba(217,70,239,0.5)]">
          Cyber Snake
        </h1>
        <p className="text-cyan-400/80 text-sm md:text-base tracking-widest">
          SYNC • CONSUME • SURVIVE
        </p>
      </header>

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-[1fr_350px] gap-8 items-start">
        
        {/* LEFT PANEL - GAME */}
        <div className="flex flex-col items-center w-full">
          {/* Game Stats */}
          <div className="w-full max-w-md flex justify-between items-center mb-4 px-2 border-b border-cyan-500/30 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-cyan-400 uppercase tracking-widest text-xs font-bold">Score</span>
              <span className="text-2xl font-black text-fuchsia-400 drop-shadow-[0_0_8px_rgba(217,70,239,0.6)]">
                {score.toString().padStart(4, '0')}
              </span>
            </div>
            <div className="flex items-center gap-2 text-zinc-500 text-xs">
              Controls: <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded text-cyan-400 font-sans">WASD</kbd> or <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded text-cyan-400 font-sans">Arrows</kbd>
            </div>
          </div>

          {/* Game Board Container */}
          <div className="relative w-full max-w-md aspect-square bg-zinc-900 border-2 border-cyan-500/50 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/20">
            {/* Grid Lines (Decorative) */}
            <div 
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(to right, #06b6d4 1px, transparent 1px), linear-gradient(to bottom, #06b6d4 1px, transparent 1px)`,
                backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`
              }}
            />

            {/* Food */}
            <div 
              className="absolute bg-fuchsia-500 rounded-sm shadow-[0_0_10px_rgba(217,70,239,0.8)]"
              style={{
                width: `${100 / GRID_SIZE}%`,
                height: `${100 / GRID_SIZE}%`,
                left: `${(food.x * 100) / GRID_SIZE}%`,
                top: `${(food.y * 100) / GRID_SIZE}%`,
                transition: 'all 0.1s ease-in-out'
              }}
            />

            {/* Snake */}
            {snake.map((segment, index) => {
              const isHead = index === 0;
              return (
                <div 
                  key={`${segment.x}-${segment.y}-${index}`}
                  className={`absolute rounded-sm ${isHead ? 'bg-cyan-300 z-10 shadow-[0_0_12px_rgba(103,232,249,0.9)]' : 'bg-cyan-500/80 shadow-[0_0_8px_rgba(6,182,212,0.5)]'}`}
                  style={{
                    width: `${100 / GRID_SIZE}%`,
                    height: `${100 / GRID_SIZE}%`,
                    left: `${(segment.x * 100) / GRID_SIZE}%`,
                    top: `${(segment.y * 100) / GRID_SIZE}%`,
                    border: '1px solid rgba(0,0,0,0.3)',
                  }}
                />
              )
            })}

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-20 text-center animate-in fade-in duration-300">
                <AlertCircle className="w-12 h-12 text-fuchsia-500 mb-4 drop-shadow-[0_0_15px_rgba(217,70,239,0.8)]" />
                <h2 className="text-3xl font-black text-white mb-2 tracking-wider">SYSTEM FAILURE</h2>
                <p className="text-cyan-400 mb-6">Final Score: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold tracking-widest rounded transition-all hover:shadow-[0_0_20px_rgba(217,70,239,0.6)] active:scale-95"
                >
                  REBOOT [SPACE]
                </button>
              </div>
            )}

            {isGamePaused && !gameOver && (
               <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                 <h2 className="text-2xl font-bold text-cyan-400 tracking-widest animate-pulse">PAUSED</h2>
                 <p className="text-zinc-400 text-sm mt-2">Press 'P' to resume</p>
               </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL - MUSIC PLAYER */}
        <div className="w-full flex flex-col pt-8 md:pt-0">
          <div className="bg-zinc-900 border border-fuchsia-500/30 rounded-xl p-6 shadow-[0_0_20px_rgba(217,70,239,0.1)] relative overflow-hidden group">
            {/* Player background glow */}
            <div className="absolute -inset-4 bg-gradient-to-br from-fuchsia-500/10 to-cyan-500/10 blur-xl z-0 pointer-events-none group-hover:opacity-100 opacity-50 transition-opacity duration-500" />
            
            <div className="relative z-10 flex flex-col w-full h-full">
              <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
                <Volume2 className="w-5 h-5 text-fuchsia-400" />
                <h3 className="uppercase tracking-widest text-sm font-bold text-zinc-300">Audio Sync module</h3>
              </div>

              {/* Now Playing Art/Viz mock */}
              <div className="w-full aspect-video bg-black rounded-lg mb-6 flex flex-col items-center justify-center border border-zinc-800 relative overflow-hidden">
                {isPlaying ? (
                  <div className="flex items-end gap-1 h-12">
                    {[...Array(12)].map((_, i) => (
                      <div 
                        key={i} 
                        className="w-2 bg-gradient-to-t from-fuchsia-600 to-cyan-400 rounded-t-sm animate-pulse"
                        style={{
                          height: `${Math.random() * 100}%`,
                          animationDuration: `${0.3 + Math.random() * 0.5}s`,
                          animationDelay: `${Math.random() * 0.5}s`
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-zinc-600 tracking-widest text-xs font-bold uppercase">Signal Lost</div>
                )}
              </div>

              {/* Track Info */}
              <div className="text-center mb-8">
                <h4 className="text-lg font-bold text-white mb-1 truncate px-2">{currentTrack.title}</h4>
                <p className="text-cyan-400/80 text-sm font-medium">{currentTrack.artist}</p>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-6 mt-auto pb-2">
                <button 
                  onClick={skipBackward}
                  className="p-3 text-zinc-400 hover:text-cyan-400 transition-colors focus:outline-none"
                >
                  <SkipBack className="w-6 h-6 fill-current" />
                </button>
                
                <button 
                  onClick={togglePlay}
                  className="p-4 bg-gradient-to-br from-cyan-500 to-fuchsia-600 rounded-full text-white hover:scale-105 hover:shadow-[0_0_20px_rgba(217,70,239,0.5)] transition-all focus:outline-none"
                >
                  {isPlaying ? (
                     <Pause className="w-7 h-7 fill-current" />
                  ) : (
                     <Play className="w-7 h-7 fill-current ml-1" />
                  )}
                </button>
                
                <button 
                  onClick={skipForward}
                  className="p-3 text-zinc-400 hover:text-cyan-400 transition-colors focus:outline-none"
                >
                  <SkipForward className="w-6 h-6 fill-current" />
                </button>
              </div>

              {/* Hidden audio element */}
              <audio 
                ref={audioRef} 
                src={currentTrack.url} 
                onEnded={handleEnded}
                preload="metadata"
              />
            </div>
          </div>
          
          {/* Track List */}
          <div className="mt-4 flex flex-col gap-2">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 mb-2 font-bold px-2">Playlist</h4>
            {TRACKS.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setIsPlaying(true);
                }}
                className={`flex flex-col text-left px-4 py-3 rounded-lg transition-colors border group relative overflow-hidden ${
                  currentTrackIndex === idx 
                    ? 'bg-fuchsia-500/10 border-fuchsia-500/50' 
                    : 'bg-zinc-900 border-zinc-800 hover:border-cyan-500/30'
                }`}
              >
                {/* Playing indicator strip */}
                {currentTrackIndex === idx && isPlaying && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-fuchsia-500 shadow-[0_0_8px_#d946ef]" />
                )}
                
                <span className={`text-sm font-bold truncate transition-colors ${currentTrackIndex === idx ? 'text-fuchsia-400' : 'text-zinc-300 group-hover:text-cyan-400'}`}>
                  {track.title}
                </span>
                <span className="text-xs text-zinc-500">{track.artist}</span>
              </button>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}

