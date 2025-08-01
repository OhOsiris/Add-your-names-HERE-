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
  const [camera, setCamera] = useState({ x: 0 });
  const [hearts, setHearts] = useState([]);
  const [powerUps, setPowerUps] = useState([]);
  const [keys, setKeys] = useState({});

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 400;
  const WORLD_WIDTH = 3200; // 4x wider world
  const GRAVITY = 0.8;
  const JUMP_FORCE = -15;
  const GROUND_Y = 350;
  const PLAYER_COLOR = '#ff69b4'; // Hot pink for the girl character
  const HEART_COLOR = '#ff1744'; // Red hearts
  const POWERUP_COLOR = '#ffd700'; // Gold for powerups
  
  // Extended platform definitions across the wider world
  const PLATFORMS = [
    // Starting area
    { x: 150, y: 280, width: 100, height: 15 },
    { x: 300, y: 220, width: 120, height: 15 },
    { x: 500, y: 260, width: 80, height: 15 },
    { x: 650, y: 200, width: 100, height: 15 },
    
    // Middle section
    { x: 850, y: 240, width: 120, height: 15 },
    { x: 1050, y: 180, width: 100, height: 15 },
    { x: 1200, y: 160, width: 150, height: 15 },
    { x: 1400, y: 220, width: 90, height: 15 },
    { x: 1600, y: 280, width: 110, height: 15 },
    { x: 1800, y: 200, width: 120, height: 15 },
    
    // Advanced section
    { x: 2000, y: 160, width: 80, height: 15 },
    { x: 2150, y: 120, width: 100, height: 15 },
    { x: 2350, y: 180, width: 120, height: 15 },
    { x: 2550, y: 240, width: 90, height: 15 },
    { x: 2750, y: 140, width: 130, height: 15 },
    { x: 2950, y: 200, width: 100, height: 15 },
    
    // Final area
    { x: 3100, y: 160, width: 80, height: 15 },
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

  // Spawn hearts and powerups across the world
  useEffect(() => {
    if (gameState === 'playing') {
      const heartInterval = setInterval(() => {
        // Create hearts across the world, focusing on areas near the player
        const playerWorldX = player.x;
        const spawnRangeStart = Math.max(0, playerWorldX - 400);
        const spawnRangeEnd = Math.min(WORLD_WIDTH, playerWorldX + 1200);
        
        // Find platforms in spawn range
        const nearbyPlatforms = PLATFORMS.filter(p => 
          p.x >= spawnRangeStart && p.x <= spawnRangeEnd
        );
        
        if (nearbyPlatforms.length > 0 || Math.random() > 0.7) {
          const platformOrGround = Math.random() > 0.3 && nearbyPlatforms.length > 0 ? 
            nearbyPlatforms[Math.floor(Math.random() * nearbyPlatforms.length)] : 
            { x: spawnRangeStart + Math.random() * (spawnRangeEnd - spawnRangeStart - 50), y: GROUND_Y, width: 50, height: 0 };
          
          setHearts(prev => [...prev, {
            id: Date.now() + Math.random(),
            x: platformOrGround.x + Math.random() * Math.max(20, platformOrGround.width - 20),
            y: platformOrGround.y - 25,
            width: 20,
            height: 20,
          }]);
        }
      }, 1200);

      // Spawn powerups less frequently across the world
      const powerUpInterval = setInterval(() => {
        const playerWorldX = player.x;
        const spawnRangeStart = Math.max(0, playerWorldX - 200);
        const spawnRangeEnd = Math.min(WORLD_WIDTH, playerWorldX + 800);
        
        const nearbyPlatforms = PLATFORMS.filter(p => 
          p.x >= spawnRangeStart && p.x <= spawnRangeEnd
        );
        
        if (nearbyPlatforms.length > 0) {
          const platform = nearbyPlatforms[Math.floor(Math.random() * nearbyPlatforms.length)];
          setPowerUps(prev => [...prev, {
            id: Date.now() + Math.random(),
            x: platform.x + Math.random() * (platform.width - 25),
            y: platform.y - 30,
            width: 25,
            height: 25,
          }]);
        }
      }, 6000);

      return () => {
        clearInterval(heartInterval);
        clearInterval(powerUpInterval);
      };
    }
  }, [gameState, player.x]);

  // Game loop
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // Update camera to follow player (with some offset)
    setCamera(prevCamera => {
      const targetCameraX = Math.max(0, Math.min(WORLD_WIDTH - CANVAS_WIDTH, player.x - CANVAS_WIDTH / 3));
      // Smooth camera movement
      const newCameraX = prevCamera.x + (targetCameraX - prevCamera.x) * 0.1;
      return { x: newCameraX };
    });

    // Clear canvas
    ctx.fillStyle = '#87CEEB'; // Sky blue background
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw clouds in background (parallax effect)
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const cloudX = (i * 400) - (camera.x * 0.3) % (WORLD_WIDTH * 0.3);
      const cloudY = 50 + (i % 3) * 30;
      if (cloudX > -100 && cloudX < CANVAS_WIDTH + 100) {
        // Simple cloud shape
        ctx.beginPath();
        ctx.arc(cloudX, cloudY, 20, 0, Math.PI * 2);
        ctx.arc(cloudX + 25, cloudY, 25, 0, Math.PI * 2);
        ctx.arc(cloudX + 50, cloudY, 20, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    // Draw ground extending across the world
    ctx.fillStyle = '#90EE90'; // Light green
    ctx.fillRect(-camera.x, GROUND_Y, WORLD_WIDTH, CANVAS_HEIGHT - GROUND_Y);
    
    // Add ground texture/pattern
    ctx.fillStyle = '#7CCD7C';
    for (let x = 0; x < WORLD_WIDTH; x += 40) {
      if (x - camera.x > -40 && x - camera.x < CANVAS_WIDTH + 40) {
        ctx.fillRect(x - camera.x, GROUND_Y + 10, 20, 5);
      }
    }

    // Draw platforms (only visible ones for performance)
    ctx.fillStyle = '#8B4513'; // Brown platforms
    PLATFORMS.forEach(platform => {
      const screenX = platform.x - camera.x;
      if (screenX > -platform.width && screenX < CANVAS_WIDTH) {
        ctx.fillRect(screenX, platform.y, platform.width, platform.height);
        // Add platform highlight
        ctx.fillStyle = '#DEB887';
        ctx.fillRect(screenX, platform.y, platform.width, 3);
        ctx.fillStyle = '#8B4513';
      }
    });

    if (gameState === 'playing') {
      // Update player physics and platform collision
      setPlayer(prev => {
        let newPlayer = { ...prev };
        
        // Handle powerup timer
        if (newPlayer.powerUpTimer > 0) {
          newPlayer.powerUpTimer -= 1;
          if (newPlayer.powerUpTimer <= 0) {
            newPlayer.isPoweredUp = false;
            newPlayer.width = 30;
            newPlayer.height = 30;
          }
        }
        
        // Handle movement
        const moveSpeed = newPlayer.isPoweredUp ? 7 : 5;
        if (keys['arrowleft'] || keys['a']) {
          newPlayer.x = Math.max(0, newPlayer.x - moveSpeed);
        }
        if (keys['arrowright'] || keys['d']) {
          newPlayer.x = Math.min(WORLD_WIDTH - newPlayer.width, newPlayer.x + moveSpeed);
        }
        if ((keys['arrowup'] || keys['w'] || keys[' ']) && !newPlayer.isJumping) {
          newPlayer.velocityY = newPlayer.isPoweredUp ? JUMP_FORCE * 1.2 : JUMP_FORCE;
          newPlayer.isJumping = true;
        }

        // Apply gravity
        newPlayer.velocityY += GRAVITY;
        newPlayer.y += newPlayer.velocityY;

        // Platform collision detection
        let onPlatform = false;
        
        // Check collision with platforms
        PLATFORMS.forEach(platform => {
          if (newPlayer.x < platform.x + platform.width &&
              newPlayer.x + newPlayer.width > platform.x &&
              newPlayer.y + newPlayer.height > platform.y &&
              newPlayer.y + newPlayer.height < platform.y + platform.height + 10 &&
              newPlayer.velocityY > 0) {
            newPlayer.y = platform.y - newPlayer.height;
            newPlayer.velocityY = 0;
            newPlayer.isJumping = false;
            onPlatform = true;
          }
        });

        // Ground collision
        if (newPlayer.y >= GROUND_Y - newPlayer.height) {
          newPlayer.y = GROUND_Y - newPlayer.height;
          newPlayer.velocityY = 0;
          newPlayer.isJumping = false;
          onPlatform = true;
        }

        return newPlayer;
      });

      // Clean up distant hearts and powerups for performance
      setHearts(prev => prev.filter(heart => 
        Math.abs(heart.x - player.x) < 1000 && Date.now() - heart.id < 20000
      ));
      
      setPowerUps(prev => prev.filter(powerUp => 
        Math.abs(powerUp.x - player.x) < 1000 && Date.now() - powerUp.id < 25000
      ));

      // Check heart collisions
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
            scoreIncrease += player.isPoweredUp ? 20 : 10; // Double points when powered up
          } else {
            remainingHearts.push(heart);
          }
        });

        if (scoreIncrease > 0) {
          setScore(prevScore => prevScore + scoreIncrease);
        }

        return remainingHearts;
      });

      // Check powerup collisions
      setPowerUps(prev => {
        const remainingPowerUps = [];

        prev.forEach(powerUp => {
          if (
            player.x < powerUp.x + powerUp.width &&
            player.x + player.width > powerUp.x &&
            player.y < powerUp.y + powerUp.height &&
            player.y + player.height > powerUp.y
          ) {
            // Activate powerup
            setPlayer(prevPlayer => ({
              ...prevPlayer,
              isPoweredUp: true,
              powerUpTimer: 300, // 5 seconds at 60fps
              width: 45,
              height: 45,
            }));
          } else {
            remainingPowerUps.push(powerUp);
          }
        });

        return remainingPowerUps;
      });
    }

    // Draw player (cute girl character) - adjust for camera
    const playerScreenX = player.x - camera.x;
    const playerSize = player.isPoweredUp ? 45 : 30;
    ctx.fillStyle = player.isPoweredUp ? '#ff1493' : PLAYER_COLOR; // Brighter pink when powered up
    ctx.fillRect(playerScreenX, player.y, playerSize, playerSize);
    
    // Draw simple face (adjusted for size)
    ctx.fillStyle = '#000';
    const eyeSize = player.isPoweredUp ? 4 : 3;
    const faceScale = player.isPoweredUp ? 1.5 : 1;
    ctx.fillRect(playerScreenX + 8 * faceScale, player.y + 8 * faceScale, eyeSize, eyeSize); // Left eye
    ctx.fillRect(playerScreenX + (19 * faceScale), player.y + 8 * faceScale, eyeSize, eyeSize); // Right eye
    ctx.fillRect(playerScreenX + 12 * faceScale, player.y + 18 * faceScale, 6 * faceScale, 2); // Smile
    
    // Add sparkles when powered up
    if (player.isPoweredUp) {
      ctx.fillStyle = '#ffd700';
      for (let i = 0; i < 3; i++) {
        const sparkleX = playerScreenX + Math.random() * playerSize;
        const sparkleY = player.y + Math.random() * playerSize;
        ctx.fillRect(sparkleX, sparkleY, 2, 2);
      }
    }

    // Draw hearts (only visible ones)
    hearts.forEach(heart => {
      const heartScreenX = heart.x - camera.x;
      if (heartScreenX > -heart.width && heartScreenX < CANVAS_WIDTH) {
        ctx.fillStyle = HEART_COLOR;
        // Simple heart shape (rectangle with rounded top)
        ctx.fillRect(heartScreenX + 2, heart.y + 5, heart.width - 4, heart.height - 5);
        ctx.fillRect(heartScreenX + 5, heart.y + 2, heart.width - 10, 8);
      }
    });

    // Draw powerups (only visible ones)
    powerUps.forEach(powerUp => {
      const powerUpScreenX = powerUp.x - camera.x;
      if (powerUpScreenX > -powerUp.width && powerUpScreenX < CANVAS_WIDTH) {
        ctx.fillStyle = POWERUP_COLOR;
        // Simple star as diamond + cross
        ctx.fillRect(powerUpScreenX + 10, powerUp.y + 5, 5, 15); // Vertical line
        ctx.fillRect(powerUpScreenX + 5, powerUp.y + 10, 15, 5); // Horizontal line
        // Add glow effect
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(powerUpScreenX + 11, powerUp.y + 6, 3, 13);
        ctx.fillRect(powerUpScreenX + 6, powerUp.y + 11, 13, 3);
      }
    });

    // Draw UI
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText(`Hearts: ${score}`, 20, 30);
    ctx.fillText(`High Score: ${highScore}`, 20, 55);
    
    // Show distance traveled
    const distance = Math.floor(player.x / 10);
    ctx.fillText(`Distance: ${distance}m`, CANVAS_WIDTH - 200, 30);
    
    // Show powerup status
    if (player.isPoweredUp) {
      ctx.fillStyle = '#ffd700';
      ctx.font = '16px monospace';
      ctx.fillText(`SUPER RAMSHA! ${Math.ceil(player.powerUpTimer / 60)}s`, 20, 80);
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, player, camera, hearts, powerUps, keys, score, highScore]);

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
      isPoweredUp: false,
      powerUpTimer: 0,
    });
    setCamera({ x: 0 });
    setHearts([]);
    setPowerUps([]);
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
                  Adventure through a magical world collecting hearts! Use arrow keys or WASD to move and jump.
                  The world scrolls as you explore - find platforms, hearts, and golden star powerups across the land! 💕⭐🌟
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
                  "Every heart you collected represents how much I love you! The golden stars are special moments we share!" 💖⭐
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
          💡 Controls: Use Arrow Keys or WASD to move and jump! Jump on platforms to reach higher hearts and find golden star powerups!
        </p>
        <p className="text-xs text-rose-300">
          Made with 💖 especially for you, my love!
        </p>
      </div>
    </div>
  );
};

export default GameScreen;