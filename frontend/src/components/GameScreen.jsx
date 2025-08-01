import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Heart, RotateCcw, Trophy } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';

const GameScreen = () => {
  const canvasRef = useRef(null);
  const gameLoopRef = useRef(null);
  const [gameState, setGameState] = useState('menu'); // 'menu', 'playing', 'gameOver'
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('ramsha-game-highscore') || '0');
  });
  const [player, setPlayer] = useState({
    x: 50,
    y: 300,
    width: 30,
    height: 30,
    velocityY: 0,
    isJumping: false,
    isPoweredUp: false,
    powerUpTimer: 0,
  });
  const [hearts, setHearts] = useState([]);
  const [powerUps, setPowerUps] = useState([]);
  const [keys, setKeys] = useState({});

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 400;
  const GRAVITY = 0.8;
  const JUMP_FORCE = -15;
  const GROUND_Y = 350;
  const PLAYER_COLOR = '#ff69b4'; // Hot pink for the girl character
  const HEART_COLOR = '#ff1744'; // Red hearts
  const POWERUP_COLOR = '#ffd700'; // Gold for powerups
  
  // Platform definitions
  const PLATFORMS = [
    { x: 150, y: 280, width: 100, height: 15 },
    { x: 300, y: 220, width: 120, height: 15 },
    { x: 500, y: 260, width: 80, height: 15 },
    { x: 650, y: 200, width: 100, height: 15 },
    { x: 400, y: 160, width: 150, height: 15 },
    { x: 100, y: 180, width: 90, height: 15 },
    { x: 600, y: 120, width: 110, height: 15 },
  ];

  // Game initialization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
    }
  }, []);

  // Keyboard event handlers
  useEffect(() => {
    const handleKeyDown = (e) => {
      setKeys(prev => ({ ...prev, [e.key.toLowerCase()]: true }));
    };

    const handleKeyUp = (e) => {
      setKeys(prev => ({ ...prev, [e.key.toLowerCase()]: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Spawn hearts and powerups periodically
  useEffect(() => {
    if (gameState === 'playing') {
      const heartInterval = setInterval(() => {
        // Place hearts on platforms or ground
        const platformOrGround = Math.random() > 0.3 ? 
          PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)] : 
          { x: Math.random() * (CANVAS_WIDTH - 50), y: GROUND_Y, width: 0, height: 0 };
        
        setHearts(prev => [...prev, {
          id: Date.now(),
          x: platformOrGround.x + Math.random() * Math.max(20, platformOrGround.width - 20),
          y: platformOrGround.y - 25,
          width: 20,
          height: 20,
        }]);
      }, 1500);

      // Spawn powerups less frequently
      const powerUpInterval = setInterval(() => {
        const platform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
        setPowerUps(prev => [...prev, {
          id: Date.now(),
          x: platform.x + Math.random() * (platform.width - 25),
          y: platform.y - 30,
          width: 25,
          height: 25,
        }]);
      }, 8000);

      return () => {
        clearInterval(heartInterval);
        clearInterval(powerUpInterval);
      };
    }
  }, [gameState]);

  // Game loop
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.fillStyle = '#87CEEB'; // Sky blue background
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw ground
    ctx.fillStyle = '#90EE90'; // Light green
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

    if (gameState === 'playing') {
      // Update player physics
      setPlayer(prev => {
        let newPlayer = { ...prev };
        
        // Handle movement
        if (keys['arrowleft'] || keys['a']) {
          newPlayer.x = Math.max(0, newPlayer.x - 5);
        }
        if (keys['arrowright'] || keys['d']) {
          newPlayer.x = Math.min(CANVAS_WIDTH - newPlayer.width, newPlayer.x + 5);
        }
        if ((keys['arrowup'] || keys['w'] || keys[' ']) && !newPlayer.isJumping) {
          newPlayer.velocityY = JUMP_FORCE;
          newPlayer.isJumping = true;
        }

        // Apply gravity
        newPlayer.velocityY += GRAVITY;
        newPlayer.y += newPlayer.velocityY;

        // Ground collision
        if (newPlayer.y >= GROUND_Y - newPlayer.height) {
          newPlayer.y = GROUND_Y - newPlayer.height;
          newPlayer.velocityY = 0;
          newPlayer.isJumping = false;
        }

        return newPlayer;
      });

      // Update hearts
      setHearts(prev => prev
        .map(heart => ({ ...heart, x: heart.x - 3 }))
        .filter(heart => heart.x > -heart.width)
      );

      // Check collisions
      setHearts(prev => {
        const remainingHearts = [];
        let scoreIncrease = 0;

        prev.forEach(heart => {
          if (
            player.x < heart.x + heart.width &&
            player.x + player.width > heart.x &&
            player.y < heart.y + heart.height &&
            player.y + player.height > heart.y
          ) {
            scoreIncrease += 10;
          } else {
            remainingHearts.push(heart);
          }
        });

        if (scoreIncrease > 0) {
          setScore(prevScore => prevScore + scoreIncrease);
        }

        return remainingHearts;
      });
    }

    // Draw player (cute girl character)
    ctx.fillStyle = PLAYER_COLOR;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Draw simple face
    ctx.fillStyle = '#000';
    ctx.fillRect(player.x + 8, player.y + 8, 3, 3); // Left eye
    ctx.fillRect(player.x + 19, player.y + 8, 3, 3); // Right eye
    ctx.fillRect(player.x + 12, player.y + 18, 6, 2); // Smile

    // Draw hearts
    hearts.forEach(heart => {
      ctx.fillStyle = HEART_COLOR;
      // Simple heart shape (rectangle with rounded top)
      ctx.fillRect(heart.x + 2, heart.y + 5, heart.width - 4, heart.height - 5);
      ctx.fillRect(heart.x + 5, heart.y + 2, heart.width - 10, 8);
    });

    // Draw UI
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`Hearts: ${score}`, 20, 30);
    ctx.fillText(`High Score: ${highScore}`, 20, 55);

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, player, hearts, keys, score, highScore]);

  // Start/stop game loop
  useEffect(() => {
    if (gameState === 'playing') {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    }

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, gameLoop]);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setPlayer({
      x: 50,
      y: 300,
      width: 30,
      height: 30,
      velocityY: 0,
      isJumping: false,
    });
    setHearts([]);
  };

  const endGame = () => {
    setGameState('gameOver');
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('ramsha-game-highscore', score.toString());
    }
  };

  const resetGame = () => {
    setGameState('menu');
  };

  // Auto end game if player falls off screen (simple game over condition)
  useEffect(() => {
    if (gameState === 'playing' && player.y > CANVAS_HEIGHT) {
      endGame();
    }
  }, [player.y, gameState]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-purple-50 to-rose-100 flex flex-col items-center justify-center p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-rose-600 mb-2">
          💖 Ramsha's Heart Adventure 💖
        </h1>
        <p className="text-lg text-rose-500 font-medium">
          I love you, happy girlfriend's day! 
        </p>
      </div>

      <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-pink-200">
        <CardContent className="p-6">
          <canvas
            ref={canvasRef}
            className="border-2 border-pink-300 rounded-lg bg-sky-100"
            style={{ display: gameState === 'menu' ? 'none' : 'block' }}
          />

          {gameState === 'menu' && (
            <div className="w-[800px] h-[400px] flex flex-col items-center justify-center bg-gradient-to-br from-pink-200 to-rose-200 rounded-lg border-2 border-pink-300">
              <div className="text-center space-y-6">
                <Heart className="w-16 h-16 text-rose-500 mx-auto animate-pulse" />
                <h2 className="text-3xl font-bold text-rose-700">Ready to Play?</h2>
                <p className="text-rose-600 max-w-md">
                  Help our lovely girl collect hearts! Use arrow keys or WASD to move and jump.
                  Collect as many hearts as you can! 💕
                </p>
                <Button 
                  onClick={startGame}
                  className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold py-3 px-8 rounded-full transition-all duration-300 transform hover:scale-105"
                >
                  Start Game 🎮
                </Button>
              </div>
            </div>
          )}

          {gameState === 'gameOver' && (
            <div className="w-[800px] h-[400px] flex flex-col items-center justify-center bg-gradient-to-br from-rose-200 to-pink-200 rounded-lg border-2 border-pink-300">
              <div className="text-center space-y-6">
                <Trophy className="w-16 h-16 text-yellow-500 mx-auto" />
                <h2 className="text-3xl font-bold text-rose-700">Game Over!</h2>
                <div className="space-y-2">
                  <p className="text-xl text-rose-600">Hearts Collected: {score}</p>
                  <p className="text-lg text-rose-500">High Score: {highScore}</p>
                </div>
                <p className="text-rose-600 italic">
                  "Every heart you collected represents how much I love you!" 💖
                </p>
                <div className="flex gap-4">
                  <Button 
                    onClick={startGame}
                    className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold py-2 px-6 rounded-full"
                  >
                    Play Again 🎮
                  </Button>
                  <Button 
                    onClick={resetGame}
                    variant="outline"
                    className="border-pink-300 text-rose-600 hover:bg-pink-50"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Menu
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 text-center max-w-md">
        <p className="text-sm text-rose-400 mb-2">
          💡 Controls: Use Arrow Keys or WASD to move and jump!
        </p>
        <p className="text-xs text-rose-300">
          Made with 💖 especially for you, my love!
        </p>
      </div>
    </div>
  );
};

export default GameScreen;