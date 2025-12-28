// Canvas setup
const canvas = document.getElementById('fireworksCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size with device pixel ratio for HD quality
let dpr = window.devicePixelRatio || 1;
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Flash effect class
class Flash {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.radius = 0;
        this.maxRadius = Math.random() * 80 + 100;
        this.alpha = 1;
    }

    update() {
        this.radius += 15;
        this.alpha -= 0.06;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        gradient.addColorStop(0, this.color + 'ff');
        gradient.addColorStop(0.4, this.color + '66');
        gradient.addColorStop(1, this.color + '00');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.alpha <= 0;
    }
}

// Text particle class
class TextParticle {
    constructor(x, y, text) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.alpha = 1;
        this.scale = 0;
        this.targetScale = 1;
        this.vy = -2;
    }

    update() {
        this.scale += (this.targetScale - this.scale) * 0.1;
        this.y += this.vy;
        this.vy *= 0.95;
        this.alpha -= 0.012;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        const size = Math.min(50 * this.scale, 40);
        ctx.font = `bold ${size}px Arial`;
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#FF6B00';
        ctx.lineWidth = 2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }

    isDead() {
        return this.alpha <= 0;
    }
}

// Shooting star class
class ShootingStar {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = Math.random() * canvas.width / dpr;
        this.y = Math.random() * (canvas.height / dpr) * 0.3;
        this.length = Math.random() * 60 + 30;
        this.speed = Math.random() * 8 + 12;
        this.angle = Math.PI / 4 + Math.random() * 0.4;
        this.opacity = Math.random() * 0.4 + 0.4;
    }

    update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;

        if (this.x > canvas.width / dpr + 100 || this.y > canvas.height / dpr + 100) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        const gradient = ctx.createLinearGradient(
            this.x, this.y,
            this.x - Math.cos(this.angle) * this.length,
            this.y - Math.sin(this.angle) * this.length
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(
            this.x - Math.cos(this.angle) * this.length,
            this.y - Math.sin(this.angle) * this.length
        );
        ctx.stroke();
        ctx.restore();
    }
}

// Optimized Particle class
class Particle {
    constructor(x, y, color, velocity, angle, gravity = 0.05, friction = 0.98, hasSecondary = false) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.velocity = velocity;
        this.angle = angle;
        this.vx = Math.cos(angle) * velocity;
        this.vy = Math.sin(angle) * velocity;
        this.gravity = gravity;
        this.friction = friction;
        this.alpha = 1;
        this.decay = Math.random() * 0.02 + 0.02;
        this.size = Math.random() * 1.5 + 1;
        this.trail = [];
        this.maxTrailLength = 6;
        this.hasSecondary = hasSecondary;
        this.secondaryTriggered = false;
    }

    update() {
        // Store trail (reduced for performance)
        if (this.trail.length < this.maxTrailLength) {
            this.trail.push({ x: this.x, y: this.y, alpha: this.alpha });
        } else {
            this.trail.shift();
            this.trail.push({ x: this.x, y: this.y, alpha: this.alpha });
        }

        // Apply physics
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;

        this.x += this.vx;
        this.y += this.vy;

        this.alpha -= this.decay;

        // Trigger secondary explosion
        if (this.hasSecondary && !this.secondaryTriggered && this.alpha < 0.5) {
            this.secondaryTriggered = true;
            return this.createSecondaryParticles();
        }

        return null;
    }

    createSecondaryParticles() {
        const particles = [];
        const count = 6;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const velocity = Math.random() * 1.5 + 1;
            particles.push(
                new Particle(this.x, this.y, this.color, velocity, angle, 0.04, 0.96, false)
            );
        }
        return particles;
    }

    draw() {
        // Draw trail
        this.trail.forEach((point, index) => {
            const trailAlpha = (index / this.trail.length) * point.alpha * 0.4;
            ctx.beginPath();
            ctx.arc(point.x, point.y, this.size * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = `${this.color}${Math.floor(trailAlpha * 255).toString(16).padStart(2, '0')}`;
            ctx.fill();
        });

        // Draw particle with glow
        ctx.save();
        ctx.globalAlpha = this.alpha;
        
        // Glow effect
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 2.5);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(1, 'transparent');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Main particle
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.alpha <= 0;
    }
}

// Optimized Firework class
class Firework {
    constructor(startX, startY, targetX, targetY, type = 'random') {
        this.startX = startX;
        this.startY = startY;
        this.targetX = targetX;
        this.targetY = targetY;
        this.x = startX;
        this.y = startY;
        this.type = type;
        this.exploded = false;
        this.particles = [];
        this.color = this.randomColor();

        const angle = Math.atan2(targetY - startY, targetX - startX);
        const velocity = Math.random() * 2.5 + 7;
        this.vx = Math.cos(angle) * velocity;
        this.vy = Math.sin(angle) * velocity;
        this.trail = [];
        this.maxTrailLength = 12;
    }

    randomColor() {
        const colors = [
            '#00F5FF', '#00FFFF', '#0FF0FC', '#1E90FF',
            '#4169E1', '#6A5ACD', '#7B68EE', '#9370DB',
            '#BA55D3', '#DA70D6', '#FF00FF', '#FF1493',
            '#FF69B4', '#FFB6C1', '#FFC0CB', '#FF6347',
            '#FF4500', '#FF8C00', '#FFA500', '#FFD700',
            '#FFFF00', '#ADFF2F', '#7FFF00', '#00FF00',
            '#00FA9A', '#00FF7F', '#3CB371', '#2E8B57'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        if (!this.exploded) {
            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > this.maxTrailLength) {
                this.trail.shift();
            }

            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.12;

            const distance = Math.sqrt(
                Math.pow(this.targetX - this.x, 2) + 
                Math.pow(this.targetY - this.y, 2)
            );

            if (distance < 10 || this.vy >= 0) {
                this.explode();
            }
        } else {
            const newParticles = [];
            this.particles = this.particles.filter(particle => {
                const secondaryParticles = particle.update();
                if (secondaryParticles) {
                    newParticles.push(...secondaryParticles);
                }
                return !particle.isDead();
            });
            this.particles.push(...newParticles);
        }
    }

    explode() {
        this.exploded = true;
        
        flashes.push(new Flash(this.x, this.y, this.color));
        
        if (Math.random() < 0.12) {
            const texts = ['TUAA', 'BOOM!', '🎆', '✨', '💫'];
            textParticles.push(new TextParticle(this.x, this.y, texts[Math.floor(Math.random() * texts.length)]));
        }
        
        const types = ['fullCircle', 'ring', 'burst', 'spiral', 'star', 'willow', 'crossette', 'palm', 'chrysanthemum', 'neon'];
        const explosionType = this.type === 'random' 
            ? types[Math.floor(Math.random() * types.length)]
            : this.type;

        switch (explosionType) {
            case 'fullCircle':
                this.makeFullCircleFirework();
                break;
            case 'ring':
                this.makeRingFirework();
                break;
            case 'burst':
                this.makeBurstFirework();
                break;
            case 'spiral':
                this.makeSpiralFirework();
                break;
            case 'star':
                this.makeStarFirework();
                break;
            case 'willow':
                this.makeWillowFirework();
                break;
            case 'crossette':
                this.makeCrossetteFirework();
                break;
            case 'palm':
                this.makePalmFirework();
                break;
            case 'chrysanthemum':
                this.makeChrysanthemumFirework();
                break;
            case 'neon':
                this.makeNeonFirework();
                break;
        }
    }

    makeFullCircleFirework() {
        const particleCount = Math.random() * 40 + 80;
        const color = this.randomColor();
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const velocity = Math.random() * 3.5 + 5;
            this.particles.push(
                new Particle(this.x, this.y, color, velocity, angle, 0.05, 0.98, Math.random() < 0.25)
            );
        }
    }

    makeRingFirework() {
        const rings = 3;
        for (let ring = 0; ring < rings; ring++) {
            const particleCount = 25 + ring * 15;
            const color = this.randomColor();
            const baseVelocity = 3.5 + ring * 1.8;
            
            for (let i = 0; i < particleCount; i++) {
                const angle = (Math.PI * 2 * i) / particleCount;
                const velocity = baseVelocity + Math.random() * 1.5;
                this.particles.push(
                    new Particle(this.x, this.y, color, velocity, angle)
                );
            }
        }
    }

    makeBurstFirework() {
        const particleCount = Math.random() * 80 + 120;
        
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 7 + 2;
            const color = this.randomColor();
            this.particles.push(
                new Particle(this.x, this.y, color, velocity, angle, 0.08, 0.94)
            );
        }
    }

    makeSpiralFirework() {
        const spirals = 5;
        const particlesPerSpiral = 25;
        
        for (let s = 0; s < spirals; s++) {
            const color = this.randomColor();
            const spiralOffset = (Math.PI * 2 * s) / spirals;
            
            for (let i = 0; i < particlesPerSpiral; i++) {
                const angle = spiralOffset + (Math.PI * 4 * i) / particlesPerSpiral;
                const velocity = 2.5 + (i / particlesPerSpiral) * 4.5;
                this.particles.push(
                    new Particle(this.x, this.y, color, velocity, angle)
                );
            }
        }
    }

    makeStarFirework() {
        const points = 5;
        const particlesPerPoint = 18;
        const color = this.randomColor();
        
        for (let p = 0; p < points; p++) {
            const baseAngle = (Math.PI * 2 * p) / points - Math.PI / 2;
            
            for (let i = 0; i < particlesPerPoint; i++) {
                const spread = 0.25;
                const angle = baseAngle + (Math.random() - 0.5) * spread;
                const velocity = 3.5 + Math.random() * 3.5;
                this.particles.push(
                    new Particle(this.x, this.y, color, velocity, angle)
                );
            }
        }
    }

    makeWillowFirework() {
        const particleCount = 120;
        const color = this.randomColor();
        
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 2.5 + 2;
            this.particles.push(
                new Particle(this.x, this.y, color, velocity, angle, 0.15, 0.91, true)
            );
        }
    }

    makeCrossetteFirework() {
        const arms = 8;
        const particlesPerArm = 12;
        
        for (let a = 0; a < arms; a++) {
            const color = this.randomColor();
            const baseAngle = (Math.PI * 2 * a) / arms;
            
            for (let i = 0; i < particlesPerArm; i++) {
                const angle = baseAngle;
                const velocity = 4.5 + i * 0.25;
                this.particles.push(
                    new Particle(this.x, this.y, color, velocity, angle, 0.04, 0.97, i > 8)
                );
            }
        }
    }

    makePalmFirework() {
        const particleCount = 90;
        const color = this.randomColor();
        
        for (let i = 0; i < particleCount; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI / 3;
            const velocity = Math.random() * 5.5 + 3.5;
            this.particles.push(
                new Particle(this.x, this.y, color, velocity, angle, 0.12, 0.93)
            );
        }
    }

    makeChrysanthemumFirework() {
        const layers = 4;
        const color1 = this.randomColor();
        const color2 = this.randomColor();
        
        for (let layer = 0; layer < layers; layer++) {
            const particleCount = 25 + layer * 10;
            const color = layer % 2 === 0 ? color1 : color2;
            const velocity = 2.8 + layer * 1.3;
            
            for (let i = 0; i < particleCount; i++) {
                const angle = (Math.PI * 2 * i) / particleCount;
                this.particles.push(
                    new Particle(this.x, this.y, color, velocity, angle, 0.06, 0.95)
                );
            }
        }
    }

    makeNeonFirework() {
        const particleCount = 100;
        const colors = ['#00F5FF', '#FF00FF', '#00FF00', '#FFFF00'];
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const velocity = Math.random() * 4 + 4.5;
            const color = colors[Math.floor(Math.random() * colors.length)];
            this.particles.push(
                new Particle(this.x, this.y, color, velocity, angle, 0.04, 0.97)
            );
        }
    }

    draw() {
        if (!this.exploded) {
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            this.trail.forEach((point) => {
                ctx.lineTo(point.x, point.y);
            });
            ctx.strokeStyle = `${this.color}99`;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.save();
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 8;
            ctx.shadowColor = this.color;
            ctx.fill();
            ctx.restore();
        } else {
            this.particles.forEach(particle => particle.draw());
        }
    }

    isDone() {
        return this.exploded && this.particles.length === 0;
    }
}

// Arrays for effects
let fireworks = [];
let flashes = [];
let textParticles = [];
let shootingStars = [];
let autoLaunch = true;
let lastAutoLaunch = Date.now();

// Create shooting stars (fewer for mobile)
const starCount = window.innerWidth < 768 ? 2 : 3;
for (let i = 0; i < starCount; i++) {
    shootingStars.push(new ShootingStar());
}

// Controls
document.getElementById('autoLaunchBtn').addEventListener('click', function() {
    autoLaunch = !autoLaunch;
    this.textContent = `Auto Launch: ${autoLaunch ? 'ON' : 'OFF'}`;
    this.classList.toggle('active');
});

document.getElementById('clearBtn').addEventListener('click', function() {
    fireworks = [];
    flashes = [];
    textParticles = [];
});

// Mouse/touch interaction
function handleInteraction(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    
    fireworks.push(new Firework(
        rect.width / 2,
        rect.height,
        x,
        y
    ));
}

canvas.addEventListener('click', handleInteraction);
canvas.addEventListener('touchstart', handleInteraction);

// Auto launch fireworks (adjusted for performance)
function autoLaunchFirework() {
    const interval = window.innerWidth < 768 ? 900 : 700;
    if (autoLaunch && Date.now() - lastAutoLaunch > interval) {
        const rect = canvas.getBoundingClientRect();
        const x = Math.random() * rect.width;
        const y = Math.random() * (rect.height * 0.5);
        
        fireworks.push(new Firework(
            Math.random() * rect.width,
            rect.height,
            x,
            y
        ));
        
        lastAutoLaunch = Date.now();
    }
}

// Animation loop with performance optimization
let lastFrameTime = Date.now();
function animate() {
    const now = Date.now();
    const deltaTime = now - lastFrameTime;
    
    // Limit to 60fps
    if (deltaTime < 16) {
        requestAnimationFrame(animate);
        return;
    }
    
    lastFrameTime = now;

    // Create trail effect
    ctx.fillStyle = 'rgba(10, 10, 26, 0.18)';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // Draw shooting stars
    shootingStars.forEach(star => {
        star.update();
        star.draw();
    });

    // Auto launch
    autoLaunchFirework();

    // Update and draw flashes
    flashes = flashes.filter(flash => {
        flash.update();
        flash.draw();
        return !flash.isDead();
    });

    // Update and draw text particles
    textParticles = textParticles.filter(text => {
        text.update();
        text.draw();
        return !text.isDead();
    });

    // Update and draw fireworks
    fireworks = fireworks.filter(firework => {
        firework.update();
        firework.draw();
        return !firework.isDone();
    });

    requestAnimationFrame(animate);
}

// Start animation
animate();

console.log('🎆 Futuristic HD fireworks animation loaded!');