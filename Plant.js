/**
 * Plant.js
 * Клас рослин для симуляції
 * Рослини можуть бути їжею для тварин та юнітів, деякі отруйні
 */

// Типи рослин
export const PlantType = {
    GRASS: 'grass',           // Трава - їстівна для всіх
    BERRY: 'berry',           // Ягоди - їстівні для всіх, більше енергії
    MUSHROOM: 'mushroom',     // Гриби - можуть бути отруйними
    FLOWER: 'flower',         // Квіти - декоративні, мало енергії
    CACTUS: 'cactus',         // Кактус - отруйний, але дає воду
    TREE: 'tree'              // Дерево - дає багато енергії, довго росте
};

// Типи отрути
export const PoisonTarget = {
    NONE: null,               // Не отруйна
    ANIMALS: 'animals',       // Отруйна для тварин
    UNITS: 'units',           // Отруйна для юнітів (людей)
    ALL: 'all'                // Отруйна для всіх
};

// Інформація про типи рослин
export const PlantInfo = {
    [PlantType.GRASS]: {
        name: 'Трава',
        emoji: '🌿',
        energy: 15,
        growTime: 300,
        color: { h: 120, s: 70, b: 50 },
        size: 8,
        poisonChance: 0
    },
    [PlantType.BERRY]: {
        name: 'Ягоди',
        emoji: '🫐',
        energy: 35,
        growTime: 500,
        color: { h: 280, s: 80, b: 60 },
        size: 10,
        poisonChance: 0.1
    },
    [PlantType.MUSHROOM]: {
        name: 'Гриб',
        emoji: '🍄',
        energy: 25,
        growTime: 400,
        color: { h: 30, s: 60, b: 70 },
        size: 12,
        poisonChance: 0.4
    },
    [PlantType.FLOWER]: {
        name: 'Квітка',
        emoji: '🌸',
        energy: 10,
        growTime: 350,
        color: { h: 330, s: 70, b: 80 },
        size: 9,
        poisonChance: 0.05
    },
    [PlantType.CACTUS]: {
        name: 'Кактус',
        emoji: '🌵',
        energy: 20,
        growTime: 600,
        color: { h: 100, s: 60, b: 40 },
        size: 14,
        poisonChance: 0.6
    },
    [PlantType.TREE]: {
        name: 'Дерево',
        emoji: '🌳',
        energy: 60,
        growTime: 1000,
        color: { h: 100, s: 50, b: 35 },
        size: 25,
        poisonChance: 0,
        isTree: true
    }
};

// Глобальний лічильник ID для рослин
let plantIdCounter = 0;

export class Plant {
    /**
     * Конструктор рослини
     * @param {number} x - позиція X
     * @param {number} y - позиція Y
     * @param {string} type - тип рослини
     * @param {object} p - p5.js instance
     */
    constructor(x, y, type, p) {
        this.p = p;
        this.id = ++plantIdCounter;
        
        this.x = x;
        this.y = y;
        this.type = type || this.getRandomType();
        
        const info = PlantInfo[this.type];
        this.energy = info.energy;
        this.maxEnergy = info.energy;
        this.size = info.size * (0.8 + Math.random() * 0.4);
        this.growTime = info.growTime;
        this.age = 0;
        this.mature = false;
        
        // Отруйність
        this.poisonTarget = this.determinePoisonTarget(info.poisonChance);
        
        // Віруси які переносить рослина
        this.viruses = [];
        
        // Візуальні параметри
        this.swayOffset = Math.random() * 1000;
        this.alive = true;
    }
    
    /**
     * Отримати випадковий тип рослини
     */
    getRandomType() {
        const types = Object.values(PlantType);
        const weights = [0.4, 0.2, 0.15, 0.15, 0.1]; // Трава найчастіше
        const random = Math.random();
        let cumulative = 0;
        
        for (let i = 0; i < types.length; i++) {
            cumulative += weights[i];
            if (random < cumulative) {
                return types[i];
            }
        }
        return PlantType.GRASS;
    }
    
    /**
     * Визначити отруйність рослини
     */
    determinePoisonTarget(poisonChance) {
        if (Math.random() > poisonChance) {
            return PoisonTarget.NONE;
        }
        
        const roll = Math.random();
        if (roll < 0.4) return PoisonTarget.ANIMALS;
        if (roll < 0.7) return PoisonTarget.UNITS;
        return PoisonTarget.ALL;
    }
    
    /**
     * Додати вірус до рослини
     */
    addVirus(virus) {
        if (!this.viruses.some(v => v.type === virus.type)) {
            this.viruses.push({ ...virus });
        }
    }
    
    /**
     * Перевірка чи рослина отруйна для цілі
     */
    isPoisonousFor(targetType) {
        if (this.poisonTarget === PoisonTarget.NONE) return false;
        if (this.poisonTarget === PoisonTarget.ALL) return true;
        return this.poisonTarget === targetType;
    }
    
    /**
     * Оновлення стану рослини
     */
    update() {
        if (!this.alive) return;
        
        this.age++;
        
        // Дозрівання
        if (!this.mature && this.age >= this.growTime * 0.5) {
            this.mature = true;
        }
        
        // Регенерація енергії для зрілих рослин
        if (this.mature && this.energy < this.maxEnergy) {
            this.energy = Math.min(this.maxEnergy, this.energy + 0.05);
        }
        
        // Старіння та смерть
        if (this.age > this.growTime * 3) {
            this.alive = false;
        }
    }
    
    /**
     * З'їсти рослину (повертає енергію та віруси)
     */
    consume() {
        const result = {
            energy: this.mature ? this.energy : this.energy * 0.3,
            viruses: [...this.viruses],
            poisonTarget: this.poisonTarget
        };
        
        this.energy = 0;
        this.alive = false;
        
        return result;
    }
    
    /**
     * Отримати інформацію для tooltip
     */
    getInfo() {
        const info = PlantInfo[this.type];
        const poisonText = {
            [PoisonTarget.NONE]: 'Ні',
            [PoisonTarget.ANIMALS]: '🐾 Для тварин',
            [PoisonTarget.UNITS]: '👤 Для людей',
            [PoisonTarget.ALL]: '☠️ Для всіх'
        };
        
        return {
            name: info.name,
            emoji: info.emoji,
            energy: Math.floor(this.energy),
            mature: this.mature ? 'Зріла' : 'Росте',
            poison: poisonText[this.poisonTarget],
            viruses: this.viruses.length,
            age: Math.floor(this.age / 60)
        };
    }
    
    /**
     * Малювання рослини
     */
    draw() {
        if (!this.alive) return;
        
        const p = this.p;
        const info = PlantInfo[this.type];
        const sway = Math.sin((p.frameCount + this.swayOffset) * 0.05) * 2;
        
        // Розмір залежить від зрілості
        const displaySize = this.mature ? this.size : this.size * (0.5 + (this.age / this.growTime) * 0.5);
        
        p.push();
        p.translate(this.x + sway, this.y);
        
        // Тінь
        p.noStroke();
        p.fill(0, 0, 0, 20);
        p.ellipse(0, displaySize * 0.3, displaySize * 1.5, displaySize * 0.5);
        
        // Основа рослини
        let hue = info.color.h;
        let sat = info.color.s;
        let bri = info.color.b;
        
        // Якщо отруйна - змінюємо відтінок
        if (this.poisonTarget !== PoisonTarget.NONE) {
            sat = Math.min(100, sat + 20);
            // Додаємо пульсацію для отруйних
            bri = bri + Math.sin(p.frameCount * 0.1) * 10;
        }
        
        // Малюємо в залежності від типу
        switch (this.type) {
            case PlantType.GRASS:
                this.drawGrass(displaySize, hue, sat, bri);
                break;
            case PlantType.BERRY:
                this.drawBerry(displaySize, hue, sat, bri);
                break;
            case PlantType.MUSHROOM:
                this.drawMushroom(displaySize, hue, sat, bri);
                break;
            case PlantType.FLOWER:
                this.drawFlower(displaySize, hue, sat, bri);
                break;
            case PlantType.CACTUS:
                this.drawCactus(displaySize, hue, sat, bri);
                break;
            case PlantType.TREE:
                this.drawTree(displaySize, hue, sat, bri);
                break;
        }
        
        // Індикатор отруйності
        if (this.poisonTarget !== PoisonTarget.NONE) {
            p.fill(0, 100, 100, 70);
            p.noStroke();
            p.ellipse(0, -displaySize * 0.8, 6, 6);
        }
        
        // Індикатор вірусів
        if (this.viruses.length > 0) {
            p.fill(120, 100, 80, 70);
            p.ellipse(displaySize * 0.5, -displaySize * 0.5, 5, 5);
        }
        
        p.pop();
    }
    
    drawGrass(size, h, s, b) {
        const p = this.p;
        p.stroke(h, s, b);
        p.strokeWeight(2);
        for (let i = -2; i <= 2; i++) {
            const angle = i * 0.2 + Math.sin(p.frameCount * 0.03 + i) * 0.1;
            p.line(i * 3, 0, i * 3 + Math.sin(angle) * size, -size * (0.8 + Math.random() * 0.2));
        }
        p.noStroke();
    }
    
    drawBerry(size, h, s, b) {
        const p = this.p;
        // Стебло
        p.stroke(120, 60, 40);
        p.strokeWeight(2);
        p.line(0, 0, 0, -size * 0.6);
        p.noStroke();
        
        // Ягоди
        p.fill(h, s, b);
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const bx = Math.cos(angle) * size * 0.3;
            const by = -size * 0.7 + Math.sin(angle) * size * 0.2;
            p.ellipse(bx, by, size * 0.4, size * 0.4);
        }
    }
    
    drawMushroom(size, h, s, b) {
        const p = this.p;
        // Ніжка
        p.fill(60, 20, 90);
        p.noStroke();
        p.rect(-size * 0.15, -size * 0.5, size * 0.3, size * 0.6, 2);
        
        // Шапка
        p.fill(h, s, b);
        p.arc(0, -size * 0.5, size, size * 0.8, Math.PI, 0, p.CHORD);
        
        // Плями (якщо отруйний)
        if (this.poisonTarget !== PoisonTarget.NONE) {
            p.fill(0, 0, 100, 80);
            for (let i = 0; i < 4; i++) {
                const dx = (Math.random() - 0.5) * size * 0.6;
                const dy = -size * 0.5 - Math.random() * size * 0.2;
                p.ellipse(dx, dy, 4, 4);
            }
        }
    }
    
    drawFlower(size, h, s, b) {
        const p = this.p;
        // Стебло
        p.stroke(120, 70, 50);
        p.strokeWeight(2);
        p.line(0, 0, 0, -size * 0.8);
        p.noStroke();
        
        // Пелюстки
        p.fill(h, s, b);
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + p.frameCount * 0.01;
            p.push();
            p.translate(0, -size * 0.8);
            p.rotate(angle);
            p.ellipse(size * 0.3, 0, size * 0.4, size * 0.2);
            p.pop();
        }
        
        // Центр
        p.fill(50, 90, 90);
        p.ellipse(0, -size * 0.8, size * 0.3, size * 0.3);
    }
    
    drawCactus(size, h, s, b) {
        const p = this.p;
        p.fill(h, s, b);
        p.noStroke();
        
        // Основне тіло
        p.rect(-size * 0.2, -size, size * 0.4, size, 5);
        
        // Бічні відростки
        p.rect(-size * 0.5, -size * 0.7, size * 0.3, size * 0.2, 3);
        p.rect(size * 0.2, -size * 0.5, size * 0.3, size * 0.2, 3);
        
        // Колючки
        p.stroke(h, s - 20, b + 20);
        p.strokeWeight(1);
        for (let i = 0; i < 8; i++) {
            const y = -size + i * (size / 8);
            p.line(-size * 0.2, y, -size * 0.35, y - 3);
            p.line(size * 0.2, y, size * 0.35, y - 3);
        }
        p.noStroke();
    }
    
    drawTree(size, h, s, b) {
        const p = this.p;
        
        // Стовбур
        p.fill(30, 50, 35);
        p.noStroke();
        p.rect(-size * 0.15, -size * 0.5, size * 0.3, size * 0.6, 2);
        
        // Коріння
        p.fill(30, 40, 25);
        p.triangle(-size * 0.3, 0, -size * 0.1, 0, -size * 0.15, size * 0.1);
        p.triangle(size * 0.3, 0, size * 0.1, 0, size * 0.15, size * 0.1);
        
        // Крона - кілька шарів
        p.fill(h, s, b);
        // Нижній шар
        p.ellipse(0, -size * 0.6, size * 1.2, size * 0.7);
        // Середній шар
        p.fill(h, s + 10, b - 5);
        p.ellipse(-size * 0.2, -size * 0.8, size * 0.8, size * 0.6);
        p.ellipse(size * 0.2, -size * 0.75, size * 0.7, size * 0.55);
        // Верхній шар
        p.fill(h, s + 5, b);
        p.ellipse(0, -size * 0.95, size * 0.6, size * 0.5);
        
        // Яблука/плоди на дереві якщо зріле
        if (this.mature) {
            p.fill(0, 80, 80);
            p.ellipse(-size * 0.3, -size * 0.5, 6, 6);
            p.ellipse(size * 0.25, -size * 0.7, 6, 6);
            p.ellipse(size * 0.1, -size * 0.4, 5, 5);
        }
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
