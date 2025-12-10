/**
 * Animal.js
 * Клас тварин для симуляції
 * Тварини бувають хижаками та рослиноїдними
 */

import { VirusInfo, VirusType } from './Unit.js';

// Типи тварин
export const AnimalType = {
    HERBIVORE: 'herbivore',   // Рослиноїдний
    PREDATOR: 'predator'      // Хижак
};

// Підтипи тварин
export const AnimalSpecies = {
    // Рослиноїдні
    RABBIT: 'rabbit',
    DEER: 'deer',
    SHEEP: 'sheep',
    // Хижаки
    WOLF: 'wolf',
    FOX: 'fox',
    BEAR: 'bear'
};

// Інформація про види тварин
export const AnimalInfo = {
    [AnimalSpecies.RABBIT]: {
        name: 'Кролик',
        emoji: '🐰',
        type: AnimalType.HERBIVORE,
        size: 8,
        speed: 1.8,
        health: 30,
        damage: 2,
        hungerRate: 0.08,
        color: { h: 30, s: 30, b: 80 }
    },
    [AnimalSpecies.DEER]: {
        name: 'Олень',
        emoji: '🦌',
        type: AnimalType.HERBIVORE,
        size: 14,
        speed: 1.5,
        health: 60,
        damage: 8,
        hungerRate: 0.06,
        color: { h: 25, s: 50, b: 60 }
    },
    [AnimalSpecies.SHEEP]: {
        name: 'Вівця',
        emoji: '🐑',
        type: AnimalType.HERBIVORE,
        size: 12,
        speed: 1.0,
        health: 50,
        damage: 3,
        hungerRate: 0.05,
        color: { h: 0, s: 0, b: 95 }
    },
    [AnimalSpecies.WOLF]: {
        name: 'Вовк',
        emoji: '🐺',
        type: AnimalType.PREDATOR,
        size: 14,
        speed: 1.6,
        health: 80,
        damage: 20,
        hungerRate: 0.04,
        color: { h: 220, s: 20, b: 50 }
    },
    [AnimalSpecies.FOX]: {
        name: 'Лисиця',
        emoji: '🦊',
        type: AnimalType.PREDATOR,
        size: 10,
        speed: 1.8,
        health: 50,
        damage: 12,
        hungerRate: 0.06,
        color: { h: 25, s: 90, b: 70 }
    },
    [AnimalSpecies.BEAR]: {
        name: 'Ведмідь',
        emoji: '🐻',
        type: AnimalType.PREDATOR,
        size: 18,
        speed: 1.0,
        health: 150,
        damage: 35,
        hungerRate: 0.03,
        color: { h: 25, s: 40, b: 35 }
    }
};

// Глобальний лічильник ID
let animalIdCounter = 0;

export class Animal {
    /**
     * Конструктор тварини
     */
    constructor(x, y, species, noiseManager, p) {
        this.p = p;
        this.noiseManager = noiseManager;
        this.id = ++animalIdCounter;
        
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = Math.random() * Math.PI * 2;
        
        this.species = species || this.getRandomSpecies();
        const info = AnimalInfo[this.species];
        
        this.type = info.type;
        this.name = info.name;
        
        // Характеристики
        this.size = info.size * (0.8 + Math.random() * 0.4);
        this.speed = info.speed * (0.9 + Math.random() * 0.2);
        this.maxHealth = info.health;
        this.health = this.maxHealth;
        this.damage = info.damage * (0.8 + Math.random() * 0.4);
        this.hungerRate = info.hungerRate;
        
        // Голод (0 = ситий, 100 = голодний)
        this.hunger = 20 + Math.random() * 30;
        this.maxHunger = 100;
        
        // Стан
        this.alive = true;
        this.age = 0;
        this.maxAge = 3000 + Math.random() * 2000;
        
        // Віруси
        this.viruses = [];
        
        // Поведінка
        this.target = null;
        this.fleeFrom = null;
        this.attackCooldown = 0;
        
        // Шум для руху
        this.seedX = Math.random() * 10000;
        this.seedY = Math.random() * 10000;
        
        // Візуальні ефекти
        this.blinkTimer = Math.random() * 100;
    }
    
    /**
     * Отримати випадковий вид
     */
    getRandomSpecies() {
        const species = Object.values(AnimalSpecies);
        return species[Math.floor(Math.random() * species.length)];
    }
    
    /**
     * Додати вірус
     */
    addVirus(virus) {
        if (!this.viruses.some(v => v.type === virus.type)) {
            this.viruses.push({
                ...virus,
                targetType: virus.targetType || 'animals'
            });
        }
    }
    
    /**
     * Застосувати ефекти вірусів
     */
    applyVirusEffects() {
        for (const virus of this.viruses) {
            // Віруси орієнтовані на тварин
            if (virus.targetType !== 'animals' && virus.targetType !== 'all') continue;
            
            const info = VirusInfo[virus.type];
            if (!info) continue;
            
            const strength = virus.strength || 1.0;
            
            // Застосовуємо ефект
            switch (info.gene) {
                case 'speed':
                    this.speed = Math.max(0.3, this.speed + info.effect * strength);
                    break;
                case 'strength':
                    this.damage = Math.max(1, this.damage + info.effect * strength * 10);
                    break;
                case 'lifespan':
                    this.maxAge = Math.max(500, this.maxAge + info.effect * strength * 10);
                    break;
                case 'energy':
                    this.hunger = Math.min(this.maxHunger, this.hunger + Math.abs(info.effect) * strength);
                    break;
            }
        }
    }
    
    /**
     * Оновлення стану тварини
     */
    update(time, width, height, plants, animals, units, padding = 10) {
        if (!this.alive) return;
        
        this.age++;
        this.blinkTimer++;
        
        if (this.attackCooldown > 0) this.attackCooldown--;
        
        // Застосування вірусів
        if (this.age % 60 === 0 && this.viruses.length > 0) {
            this.applyVirusEffects();
        }
        
        // Голод зростає
        this.hunger = Math.min(this.maxHunger, this.hunger + this.hungerRate);
        
        // Смерть від голоду
        if (this.hunger >= this.maxHunger) {
            this.health -= 0.5;
        }
        
        // Смерть від старості
        if (this.age > this.maxAge) {
            this.health -= 1;
        }
        
        // Смерть
        if (this.health <= 0) {
            this.alive = false;
            return;
        }
        
        // Поведінка залежить від типу
        if (this.type === AnimalType.HERBIVORE) {
            this.updateHerbivore(plants, animals, units);
        } else {
            this.updatePredator(plants, animals, units);
        }
        
        // Рух
        this.move(time, width, height, padding);
    }
    
    /**
     * Поведінка рослиноїдного - тримаються біля рослин
     */
    updateHerbivore(plants, animals, units) {
        // Тікаємо від хижаків
        const nearbyPredator = this.findNearestThreat(animals, units);
        if (nearbyPredator) {
            this.fleeFrom = nearbyPredator;
            this.target = null;
            this.isFleeing = true;
            return;
        }
        
        this.fleeFrom = null;
        this.isFleeing = false;
        
        // Шукаємо їжу якщо голодні
        if (this.hunger > 30) {
            const nearestPlant = this.findNearestPlant(plants);
            if (nearestPlant) {
                this.target = nearestPlant;
                
                // Їмо якщо близько
                const dist = this.distanceTo(nearestPlant);
                if (dist < this.size + nearestPlant.size) {
                    this.eat(nearestPlant);
                }
                return;
            }
        }
        
        // Тримаємось біля рослин навіть коли не голодні (якщо не тікаємо)
        if (!this.isFleeing) {
            const nearestPlant = this.findNearestPlant(plants, 150); // Більший радіус
            if (nearestPlant) {
                const dist = this.distanceTo(nearestPlant);
                // Якщо занадто далеко - повертаємось
                if (dist > 100) {
                    this.target = nearestPlant;
                    return;
                }
            }
        }
        
        this.target = null;
    }
    
    /**
     * Поведінка хижака - полюють зграями (вовки) або поодинці
     */
    updatePredator(plants, animals, units) {
        // Вовки полюють зграями
        if (this.species === AnimalSpecies.WOLF) {
            this.updatePackHunter(plants, animals, units);
            return;
        }
        
        // Інші хижаки - поодинці
        // Шукаємо здобич якщо голодні
        if (this.hunger > 25) {
            const prey = this.findNearestPrey(animals, units);
            if (prey) {
                this.target = prey;
                
                // Атакуємо якщо близько
                const dist = this.distanceTo(prey);
                if (dist < this.size + (prey.size || prey.genome?.size || 10) && this.attackCooldown === 0) {
                    this.attack(prey);
                }
                return;
            }
        }
        
        // Якщо дуже голодний - їмо рослини (ведмідь всеїдний)
        if (this.hunger > 60 && this.species === AnimalSpecies.BEAR) {
            const nearestPlant = this.findNearestPlant(plants);
            if (nearestPlant) {
                this.target = nearestPlant;
                const dist = this.distanceTo(nearestPlant);
                if (dist < this.size + nearestPlant.size) {
                    this.eat(nearestPlant);
                }
                return;
            }
        }
        
        this.target = null;
    }
    
    /**
     * Поведінка вовків - полюють зграями
     */
    updatePackHunter(plants, animals, units) {
        // Знаходимо інших вовків поруч
        const packMembers = animals.filter(a => 
            a.id !== this.id && 
            a.alive && 
            a.species === AnimalSpecies.WOLF &&
            this.distanceTo(a) < 100
        );
        
        // Шукаємо здобич якщо голодні
        if (this.hunger > 25) {
            const prey = this.findNearestPrey(animals, units);
            if (prey) {
                this.target = prey;
                
                // Бонус атаки від зграї
                const packBonus = 1 + packMembers.length * 0.3;
                
                // Атакуємо якщо близько
                const dist = this.distanceTo(prey);
                if (dist < this.size + (prey.size || prey.genome?.size || 10) && this.attackCooldown === 0) {
                    this.attack(prey, packBonus);
                }
                return;
            }
        }
        
        // Тримаємось зграї
        if (packMembers.length > 0) {
            const centerX = packMembers.reduce((sum, m) => sum + m.x, this.x) / (packMembers.length + 1);
            const centerY = packMembers.reduce((sum, m) => sum + m.y, this.y) / (packMembers.length + 1);
            
            const dist = Math.sqrt((this.x - centerX) ** 2 + (this.y - centerY) ** 2);
            if (dist > 50) {
                // Рухаємось до центру зграї
                this.packTarget = { x: centerX, y: centerY };
            } else {
                this.packTarget = null;
            }
        }
        
        this.target = null;
    }
    
    /**
     * Знайти найближчу загрозу
     */
    findNearestThreat(animals, units) {
        let nearest = null;
        let minDist = 100; // Радіус виявлення загрози
        
        // Хижаки
        for (const animal of animals) {
            if (!animal.alive || animal.type !== AnimalType.PREDATOR) continue;
            const dist = this.distanceTo(animal);
            if (dist < minDist) {
                minDist = dist;
                nearest = animal;
            }
        }
        
        // Агресивні юніти
        for (const unit of units) {
            if (!unit.alive || unit.genome.aggression < 0.5) continue;
            const dist = this.distanceTo(unit);
            if (dist < minDist) {
                minDist = dist;
                nearest = unit;
            }
        }
        
        return nearest;
    }
    
    /**
     * Знайти найближчу рослину
     */
    findNearestPlant(plants) {
        let nearest = null;
        let minDist = 150;
        
        for (const plant of plants) {
            if (!plant.alive || !plant.mature) continue;
            const dist = this.distanceTo(plant);
            if (dist < minDist) {
                minDist = dist;
                nearest = plant;
            }
        }
        
        return nearest;
    }
    
    /**
     * Знайти найближчу здобич
     */
    findNearestPrey(animals, units) {
        let nearest = null;
        let minDist = 120;
        
        // Рослиноїдні тварини
        for (const animal of animals) {
            if (!animal.alive || animal.type !== AnimalType.HERBIVORE) continue;
            if (animal.size > this.size * 1.5) continue; // Не атакуємо занадто великих
            const dist = this.distanceTo(animal);
            if (dist < minDist) {
                minDist = dist;
                nearest = animal;
            }
        }
        
        // Юніти (якщо дуже голодний і великий хижак)
        if (this.hunger > 70 && this.size > 15) {
            for (const unit of units) {
                if (!unit.alive) continue;
                const dist = this.distanceTo(unit);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = unit;
                }
            }
        }
        
        return nearest;
    }
    
    /**
     * З'їсти рослину
     */
    eat(plant) {
        const result = plant.consume();
        
        // Перевірка на отруту
        if (plant.isPoisonousFor('animals')) {
            this.health -= 20;
            this.hunger += 10; // Нудить
        } else {
            this.hunger = Math.max(0, this.hunger - result.energy * 0.8);
            this.health = Math.min(this.maxHealth, this.health + result.energy * 0.1);
        }
        
        // Передача вірусів
        for (const virus of result.viruses) {
            if (virus.targetType === 'animals' || virus.targetType === 'all') {
                this.addVirus(virus);
            }
        }
    }
    
    /**
     * Атакувати ціль
     * @param {object} target - ціль атаки
     * @param {number} packBonus - бонус від зграї (за замовчуванням 1)
     */
    attack(target, packBonus = 1) {
        this.attackCooldown = 30;
        
        const actualDamage = this.damage * (0.8 + Math.random() * 0.4) * packBonus;
        
        if (target.health !== undefined) {
            target.health -= actualDamage;
            
            // Передача вірусів при атаці
            for (const virus of this.viruses) {
                if (Math.random() < 0.3) { // 30% шанс передачі
                    if (target.addVirus) {
                        target.addVirus(virus);
                    } else if (target.viruses) {
                        target.viruses.push({ ...virus });
                    }
                }
            }
            
            // Якщо вбили - їмо
            if (target.health <= 0 || (target.alive !== undefined && !target.alive)) {
                target.alive = false;
                const meatEnergy = (target.maxHealth || target.maxEnergy || 50) * 0.5;
                this.hunger = Math.max(0, this.hunger - meatEnergy);
                this.health = Math.min(this.maxHealth, this.health + meatEnergy * 0.2);
                
                // Отримуємо віруси від жертви
                if (target.viruses) {
                    for (const virus of target.viruses) {
                        if (Math.random() < 0.5) {
                            this.addVirus(virus);
                        }
                    }
                }
            }
        } else if (target.energy !== undefined) {
            // Атака на юніта
            target.energy -= actualDamage;
            if (target.energy <= 0) {
                target.alive = false;
            }
        }
    }
    
    /**
     * Отримати урон
     */
    takeDamage(amount, attacker = null) {
        this.health -= amount;
        
        // Тікаємо від того хто атакує
        if (attacker && this.type === AnimalType.HERBIVORE) {
            this.fleeFrom = attacker;
        }
        
        if (this.health <= 0) {
            this.alive = false;
        }
    }
    
    /**
     * Рух
     */
    move(time, width, height, padding) {
        const p = this.p;
        let targetAngle = this.angle;
        let moveSpeed = this.speed;
        
        // Якщо тікаємо
        if (this.fleeFrom) {
            const dx = this.x - this.fleeFrom.x;
            const dy = this.y - this.fleeFrom.y;
            targetAngle = Math.atan2(dy, dx);
            moveSpeed = this.speed * 1.5; // Швидше тікаємо
        }
        // Якщо є ціль зграї (для вовків)
        else if (this.packTarget) {
            const dx = this.packTarget.x - this.x;
            const dy = this.packTarget.y - this.y;
            targetAngle = Math.atan2(dy, dx);
            moveSpeed = this.speed * 0.8;
        }
        // Якщо є ціль
        else if (this.target) {
            const dx = this.target.x - this.x;
            const dy = this.target.y - this.y;
            targetAngle = Math.atan2(dy, dx);
        }
        // Випадковий рух
        else {
            const noiseAngle = this.noiseManager.getMovementAngle(
                this.x + this.seedX,
                this.y + this.seedY,
                time
            );
            targetAngle = noiseAngle;
            moveSpeed = this.speed * 0.5;
        }
        
        // Плавний поворот
        const angleDiff = targetAngle - this.angle;
        this.angle += Math.sin(angleDiff) * 0.15;
        
        // Модифікатор швидкості від рельєфу
        let terrainSpeedMod = 1.0;
        if (typeof window !== 'undefined' && window.getTerrainAt) {
            const terrain = window.getTerrainAt(this.x, this.y);
            terrainSpeedMod = terrain.speedModifier || 1.0;
        }
        
        // Швидкість руху
        this.vx = Math.cos(this.angle) * moveSpeed * terrainSpeedMod;
        this.vy = Math.sin(this.angle) * moveSpeed * terrainSpeedMod;
        
        // Сповільнення при голоді
        if (this.hunger > 70) {
            this.vx *= 0.7;
            this.vy *= 0.7;
        }
        
        // Перевірка прохідності
        const newX = this.x + this.vx;
        const newY = this.y + this.vy;
        
        let canMove = true;
        if (typeof window !== 'undefined' && window.getTerrainAt) {
            const newTerrain = window.getTerrainAt(newX, newY);
            canMove = newTerrain.passable;
        }
        
        if (canMove) {
            this.x = newX;
            this.y = newY;
        } else {
            this.angle += Math.PI / 4 + Math.random() * Math.PI / 2;
        }
        
        // Межі
        const margin = this.size + padding;
        if (this.x < margin) { this.x = margin; this.angle = Math.PI - this.angle; }
        if (this.x > width - margin) { this.x = width - margin; this.angle = Math.PI - this.angle; }
        if (this.y < margin) { this.y = margin; this.angle = -this.angle; }
        if (this.y > height - margin) { this.y = height - margin; this.angle = -this.angle; }
    }
    
    /**
     * Відстань до об'єкта
     */
    distanceTo(obj) {
        const dx = obj.x - this.x;
        const dy = obj.y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * Отримати інформацію для tooltip
     */
    getInfo() {
        const info = AnimalInfo[this.species];
        return {
            name: info.name,
            emoji: info.emoji,
            type: this.type === AnimalType.PREDATOR ? '🔴 Хижак' : '🟢 Рослиноїдний',
            health: Math.floor(this.health),
            maxHealth: Math.floor(this.maxHealth),
            hunger: Math.floor(this.hunger),
            damage: this.damage.toFixed(1),
            speed: this.speed.toFixed(2),
            age: Math.floor(this.age / 60),
            viruses: this.viruses.length
        };
    }
    
    /**
     * Малювання тварини
     */
    draw() {
        if (!this.alive) return;
        
        const p = this.p;
        const info = AnimalInfo[this.species];
        
        p.push();
        p.translate(this.x, this.y);
        p.rotate(this.angle + Math.PI / 2);
        
        // Тінь
        p.noStroke();
        p.fill(0, 0, 0, 20);
        p.ellipse(0, this.size * 0.3, this.size * 2, this.size);
        
        // Тіло
        let hue = info.color.h;
        let sat = info.color.s;
        let bri = info.color.b;
        
        // Якщо хворий - зеленуватий відтінок
        if (this.viruses.length > 0) {
            hue = (hue + 60) % 360;
            sat = Math.min(100, sat + 20);
        }
        
        // Якщо голодний - темніший
        if (this.hunger > 70) {
            bri = bri * 0.7;
        }
        
        p.fill(hue, sat, bri);
        
        // Форма залежить від виду
        if (this.type === AnimalType.PREDATOR) {
            // Хижаки - витягнуті
            p.ellipse(0, 0, this.size * 1.2, this.size * 1.8);
            // Вуха
            p.triangle(-this.size * 0.4, -this.size * 0.8, 
                      -this.size * 0.2, -this.size * 0.5,
                      -this.size * 0.5, -this.size * 0.5);
            p.triangle(this.size * 0.4, -this.size * 0.8, 
                      this.size * 0.2, -this.size * 0.5,
                      this.size * 0.5, -this.size * 0.5);
        } else {
            // Рослиноїдні - круглі
            p.ellipse(0, 0, this.size * 1.5, this.size * 1.5);
            // Вуха
            p.ellipse(-this.size * 0.4, -this.size * 0.5, this.size * 0.4, this.size * 0.6);
            p.ellipse(this.size * 0.4, -this.size * 0.5, this.size * 0.4, this.size * 0.6);
        }
        
        // Очі
        const blink = Math.sin(this.blinkTimer * 0.1) > 0.95;
        p.fill(0, 0, 100);
        if (!blink) {
            p.ellipse(-this.size * 0.25, -this.size * 0.2, this.size * 0.3, this.size * 0.3);
            p.ellipse(this.size * 0.25, -this.size * 0.2, this.size * 0.3, this.size * 0.3);
            // Зіниці
            p.fill(0, 0, 0);
            p.ellipse(-this.size * 0.25, -this.size * 0.2, this.size * 0.15, this.size * 0.15);
            p.ellipse(this.size * 0.25, -this.size * 0.2, this.size * 0.15, this.size * 0.15);
        } else {
            p.stroke(0, 0, 0);
            p.strokeWeight(2);
            p.line(-this.size * 0.35, -this.size * 0.2, -this.size * 0.15, -this.size * 0.2);
            p.line(this.size * 0.15, -this.size * 0.2, this.size * 0.35, -this.size * 0.2);
            p.noStroke();
        }
        
        // Індикатор здоров'я
        const healthRatio = this.health / this.maxHealth;
        p.fill(0, 100, 60);
        p.rect(-this.size * 0.6, -this.size - 8, this.size * 1.2, 4, 2);
        p.fill(120 * healthRatio, 80, 80);
        p.rect(-this.size * 0.6, -this.size - 8, this.size * 1.2 * healthRatio, 4, 2);
        
        // Індикатор голоду
        const hungerRatio = this.hunger / this.maxHunger;
        p.fill(30, 100 * hungerRatio, 70);
        p.rect(-this.size * 0.6, -this.size - 3, this.size * 1.2 * hungerRatio, 2, 1);
        
        p.pop();
    }
    
    /**
     * Перевірка наведення миші
     */
    isMouseOver(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.size + 5;
    }
}
