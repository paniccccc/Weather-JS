const WeatherBackground = (() => {
  let canvas, ctx;
  let animationId;
  let particles = [];
  let currentCondition = "default";
  
  // Lightning state for thunderstorms
  let flashOpacity = 0;
  
  // Particle classes
  class RainDrop {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = -20;
      this.vy = 8 + Math.random() * 6;
      this.vx = -1 - Math.random() * 2;
      this.length = 15 + Math.random() * 15;
      this.width = 1 + Math.random() * 1.5;
      this.opacity = 0.2 + Math.random() * 0.4;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.y > canvas.height || this.x < -20) {
        this.reset();
      }
    }
    draw() {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(156, 163, 175, ${this.opacity})`;
      ctx.lineWidth = this.width;
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + this.vx, this.y + this.length);
      ctx.stroke();
    }
  }

  class SnowFlake {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = -10;
      this.r = 1 + Math.random() * 3.5;
      this.d = Math.random() * canvas.height;
      this.vy = 1 + Math.random() * 2;
      this.vx = -0.5 + Math.random() * 1;
      this.density = 1 + Math.random() * 2;
      this.opacity = 0.3 + Math.random() * 0.5;
      this.angle = Math.random() * 100;
      this.speedAngle = 0.01 + Math.random() * 0.02;
    }
    update() {
      this.y += this.vy;
      this.angle += this.speedAngle;
      this.x += Math.sin(this.angle) * 0.5 + this.vx;
      
      if (this.y > canvas.height || this.x > canvas.width || this.x < -10) {
        this.reset();
      }
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
      ctx.fill();
    }
  }

  class CloudBlob {
    constructor() {
      this.reset();
      this.x = Math.random() * canvas.width;
    }
    reset() {
      this.x = -250;
      this.y = Math.random() * (canvas.height * 0.65);
      this.r = 150 + Math.random() * 120;
      this.vx = 0.15 + Math.random() * 0.25;
      this.opacity = 0.04 + Math.random() * 0.06;
    }
    update() {
      this.x += this.vx;
      if (this.x - this.r > canvas.width) {
        this.reset();
      }
    }
    draw() {
      const gradient = ctx.createRadialGradient(
        this.x, this.y, 10, 
        this.x, this.y, this.r
      );
      
      const isDark = document.documentElement.classList.contains("dark") || 
                     document.body.classList.contains("weather-rain") ||
                     document.body.classList.contains("weather-clouds") ||
                     document.body.classList.contains("weather-thunderstorm");
                     
      const baseColor = isDark ? "71, 85, 105" : "255, 255, 255";
      
      gradient.addColorStop(0, `rgba(${baseColor}, ${this.opacity})`);
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
    }
  }

  class Mote {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height + 10;
      this.vy = -0.5 - Math.random() * 1;
      this.vx = -0.3 + Math.random() * 0.6;
      this.r = 1 + Math.random() * 3;
      this.opacity = 0.15 + Math.random() * 0.35;
      this.angle = Math.random() * 10;
    }
    update() {
      this.y += this.vy;
      this.angle += 0.005;
      this.x += Math.sin(this.angle) * 0.2 + this.vx;
      if (this.y < -10 || this.x < -10 || this.x > canvas.width + 10) {
        this.reset();
      }
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 253, 230, ${this.opacity})`;
      ctx.fill();
    }
  }

  // Set up particle counts and arrays depending on weather
  const initEffect = (condition) => {
    particles = [];
    flashOpacity = 0;
    
    let count = 0;
    switch (condition) {
      case "rain":
      case "drizzle":
        count = 110;
        for (let i = 0; i < count; i++) particles.push(new RainDrop());
        break;
      case "thunderstorm":
        count = 140;
        for (let i = 0; i < count; i++) particles.push(new RainDrop());
        break;
      case "snow":
        count = 120;
        for (let i = 0; i < count; i++) particles.push(new SnowFlake());
        break;
      case "clouds":
      case "mist":
      case "haze":
      case "fog":
        count = 12;
        for (let i = 0; i < count; i++) particles.push(new CloudBlob());
        break;
      case "clear":
        count = 40;
        for (let i = 0; i < count; i++) particles.push(new Mote());
        break;
      default:
        // Sparsely twinkle background stars
        break;
    }
  };

  // Draw background flares/effects
  const drawOverlayElements = (condition) => {
    const isDark = document.documentElement.classList.contains("dark") || 
                   document.body.classList.contains("weather-rain") ||
                   document.body.classList.contains("weather-clouds") ||
                   document.body.classList.contains("weather-thunderstorm");

    if (condition === "clear") {
      // Draw a soft glowing sun source in the top-right
      const glowX = canvas.width * 0.85;
      const glowY = canvas.height * 0.15;
      const glowR = Math.min(canvas.width, canvas.height) * 0.5;

      const gradient = ctx.createRadialGradient(
        glowX, glowY, 20, 
        glowX, glowY, glowR
      );
      gradient.addColorStop(0, "rgba(254, 240, 138, 0.25)"); // soft gold
      gradient.addColorStop(0.5, "rgba(253, 186, 116, 0.08)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

      ctx.beginPath();
      ctx.arc(glowX, glowY, glowR, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
    } else if (condition === "thunderstorm") {
      // Thunderstorm random lightning trigger
      if (Math.random() < 0.015 && flashOpacity <= 0) {
        flashOpacity = 0.85; // trigger flash
      }
      
      if (flashOpacity > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashOpacity})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        flashOpacity -= 0.06; // fade flash
      }
    }
  };

  // Resize canvas handler
  const resize = () => {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initEffect(currentCondition);
  };

  // Render loop
  const loop = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background environmental flares/overlays
    drawOverlayElements(currentCondition);

    // Update and draw active particle array
    particles.forEach((p) => {
      p.update();
      p.draw();
    });

    animationId = requestAnimationFrame(loop);
  };

  return {
    init: (canvasId) => {
      canvas = document.getElementById(canvasId);
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      
      window.addEventListener("resize", resize);
      resize();
      
      loop();
    },
    
    setEffect: (condition) => {
      const normalized = condition.trim().toLowerCase();
      if (normalized === currentCondition) return;
      currentCondition = normalized;
      initEffect(currentCondition);
    }
  };
})();
