/**
 * sketch.js
 * Головний файл симуляції з p5.js
 * Керування популяцією юнітів, UI, візуалізація
 */

import { NoiseManager } from './NoiseManager.js';
import { Unit, LifePhase, VirusType, VirusInfo } from './Unit.js';
import { Plant, PlantType, PlantInfo, PoisonTarget } from './Plant.js';
import { Animal, AnimalType, AnimalSpecies, AnimalInfo } from './Animal.js';

// Глобальні змінні симуляції
let noiseManager;
let units = [];
let plants = [];
let animals = [];
let trees = []; // Дерева
let deadUnits = []; // Зберігаємо мертвих для родоводу
let showTerrain = true; // Показувати рельєф (замість noise)
let terrainCache = null; // Кеш рельєфу
let hoveredUnit = null; // Юніт під курсором
let hoveredPlant = null;
let hoveredAnimal = null;
let isPaused = false; // Стан паузи
let totalFrames = 0; // Загальна кількість кадрів (для експорту)
let speedAccumulator = 0; // Накопичувач для дробової швидкості

// Параметри симуляції
let config = {
    initialUnits: 12,
    mutationStrength: 0.15,
    reproCost: 45,
    maxPopulation: 200,
    simSpeed: 1,           // Швидкість симуляції
    boundaryPadding: 80,   // Відступ від меж екрану
    // Нові параметри
    maxPlants: 50,
    maxAnimals: 30,
    maxTrees: 20,
    plantSpawnRate: 0.02,  // Шанс спавну рослини за кадр
    animalSpawnRate: 0.005, // Шанс спавну тварини за кадр
    treeSpawnRate: 0.002   // Шанс спавну дерева
};

// Система логування
const MAX_LOG_ENTRIES = 100;
const MAX_DEAD_UNITS = 500; // Зберігаємо останніх 500 мертвих для родоводу
let logEntries = [];
let logAutoScroll = true; // Автоскрол логу

/**
 * Додати запис до логу подій
 * @param {string} type - тип події (birth, death, attack, kill, mutation)
 * @param {string} message - текст повідомлення
 */
function addLogEntry(type, message) {
    const time = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    logEntries.unshift({ type, message, time, id: Date.now() });
    
    // Обмеження кількості записів
    if (logEntries.length > MAX_LOG_ENTRIES) {
        logEntries.pop();
    }
    
    // Оновлення DOM (тільки якщо автоскрол увімкнено)
    updateLogDisplay();
}

/**
 * Оновити відображення логу в DOM
 */
function updateLogDisplay() {
    const container = document.getElementById('log-entries');
    const logContainer = document.getElementById('log-container');
    if (!container || !logContainer) return;
    
    // Зберігаємо позицію скролу
    const wasAtTop = logContainer.scrollTop < 20;
    
    // Показуємо тільки останні 50 записів
    const visibleEntries = logEntries.slice(0, 50);
    
    container.innerHTML = visibleEntries.map(entry => `
        <div class="log-entry ${entry.type}" data-id="${entry.id}">
            <span class="time">[${entry.time}]</span> ${entry.message}
        </div>
    `).join('');
    
    // Скрол на початок тільки якщо користувач був вгорі
    if (wasAtTop && logAutoScroll) {
        logContainer.scrollTop = 0;
    }
}

/**
 * Ініціалізація логу з обробкою скролу
 */
function initLogScroll() {
    const logContainer = document.getElementById('log-container');
    if (!logContainer) return;
    
    // Відстежуємо чи користувач скролить
    logContainer.addEventListener('scroll', () => {
        // Якщо користувач проскролив вниз - вимикаємо автоскрол
        logAutoScroll = logContainer.scrollTop < 50;
    });
    
    // Кнопка повернення до нових записів
    const scrollBtn = document.createElement('button');
    scrollBtn.id = 'log-scroll-btn';
    scrollBtn.innerHTML = '↑ Нові записи';
    scrollBtn.className = 'log-scroll-btn hidden';
    scrollBtn.addEventListener('click', () => {
        logContainer.scrollTop = 0;
        logAutoScroll = true;
        scrollBtn.classList.add('hidden');
    });
    
    logContainer.parentElement.appendChild(scrollBtn);
    
    // Показуємо кнопку якщо є нові записи
    logContainer.addEventListener('scroll', () => {
        if (logContainer.scrollTop > 100) {
            scrollBtn.classList.remove('hidden');
        } else {
            scrollBtn.classList.add('hidden');
        }
    });
}

/**
 * Отримати ширину canvas з урахуванням обох sidebar
 */
function getCanvasWidth() {
    const rightSidebar = document.getElementById('sidebar');
    const leftSidebar = document.getElementById('left-sidebar');
    const rightWidth = rightSidebar ? rightSidebar.offsetWidth : 300;
    const leftWidth = leftSidebar ? leftSidebar.offsetWidth : 280;
    return window.innerWidth - rightWidth - leftWidth;
}

/**
 * Знайти юніта за ID (живого або мертвого)
 * @param {number} id - ID юніта
 * @param {boolean} includeDead - чи шукати серед мертвих
 */
function findUnitById(id, includeDead = true) {
    const alive = units.find(u => u.id === id);
    if (alive) return alive;
    if (includeDead) {
        return deadUnits.find(u => u.id === id);
    }
    return null;
}

/**
 * Оновити список юнітів у селекторі родоводу
 */
function updateUnitSelector() {
    const selector = document.getElementById('unitSelector');
    if (!selector) return;
    
    const allUnits = [...units, ...deadUnits.slice(0, 100)]; // Живі + останні 100 мертвих
    
    selector.innerHTML = '<option value="">-- Оберіть юніта --</option>';
    
    // Сортуємо: спочатку живі, потім мертві
    const sortedUnits = allUnits.sort((a, b) => {
        if (a.alive && !b.alive) return -1;
        if (!a.alive && b.alive) return 1;
        return b.generation - a.generation;
    });
    
    for (const unit of sortedUnits) {
        const option = document.createElement('option');
        option.value = unit.id;
        const status = unit.alive ? '🟢' : '💀';
        const gender = unit.gender === 'male' ? '♂' : '♀';
        option.textContent = `${status} ${gender} ${unit.name.fullName} (Gen${unit.generation})`;
        selector.appendChild(option);
    }
}

/**
 * Відобразити родовідне дерево для юніта
 */
function displayFamilyTree(unitId) {
    const infoContainer = document.getElementById('selectedUnitInfo');
    const graphContainer = document.getElementById('familyTreeGraph');
    
    if (!unitId) {
        infoContainer.innerHTML = '<p class="no-data">Оберіть юніта зі списку</p>';
        graphContainer.innerHTML = '';
        return;
    }
    
    const unit = findUnitById(parseInt(unitId));
    if (!unit) {
        infoContainer.innerHTML = '<p class="no-data">Юніта не знайдено</p>';
        return;
    }
    
    const info = unit.getInfo();
    
    // Відображення інформації про юніта
    infoContainer.innerHTML = `
        <h4>${info.fullName}</h4>
        <div class="info-row"><span class="label">ID:</span><span class="value">#${info.id}</span></div>
        <div class="info-row"><span class="label">Статус:</span><span class="value">${unit.alive ? '🟢 Живий' : '💀 Мертвий'}</span></div>
        <div class="info-row"><span class="label">Стать:</span><span class="value">${info.gender}</span></div>
        <div class="info-row"><span class="label">Фаза:</span><span class="value">${info.phase}</span></div>
        <div class="info-row"><span class="label">Покоління:</span><span class="value">${info.generation}</span></div>
        <div class="info-row"><span class="label">Вік:</span><span class="value">${info.age}с</span></div>
        <div class="info-row"><span class="label">Енергія:</span><span class="value">${info.energy}/${info.maxEnergy}</span></div>
        <div class="info-row"><span class="label">Життя:</span><span class="value">${info.lifespan}%</span></div>
        <hr style="border-color: rgba(255,255,255,0.1); margin: 10px 0;">
        <div class="info-row"><span class="label">Розмір:</span><span class="value">${info.size}</span></div>
        <div class="info-row"><span class="label">Швидкість:</span><span class="value">${info.speed}</span></div>
        <div class="info-row"><span class="label">Агресивність:</span><span class="value">${info.aggression}%</span></div>
        <div class="info-row"><span class="label">Сила:</span><span class="value">${info.strength}%</span></div>
        <div class="info-row"><span class="label">Витривалість:</span><span class="value">${info.endurance}%</span></div>
        <div class="info-row"><span class="label">Дітей:</span><span class="value">${info.childrenCount}</span></div>
        ${info.viruses.length > 0 ? `
        <hr style="border-color: rgba(255,255,255,0.1); margin: 10px 0;">
        <div style="color: #a5d6a7; font-size: 12px;">🦠 Віруси: ${info.viruses.join(', ')}</div>
        ` : ''}
    `;
    
    // Відображення родоводу
    let graphHTML = '';
    
    // Батьки
    const mother = unit.motherId ? findUnitById(unit.motherId) : null;
    const father = unit.fatherId ? findUnitById(unit.fatherId) : null;
    
    graphHTML += '<div class="tree-section"><h5>👨‍👩‍👧 Батьки</h5><div class="nodes">';
    if (mother) {
        graphHTML += createTreeNode(mother, 'mother');
    }
    if (father) {
        graphHTML += createTreeNode(father, 'father');
    }
    if (!mother && !father) {
        graphHTML += '<span class="no-data">Невідомі (перше покоління)</span>';
    }
    graphHTML += '</div></div>';
    
    // Діти
    graphHTML += '<div class="tree-section"><h5>👶 Діти</h5><div class="nodes">';
    if (unit.childrenIds.length > 0) {
        for (const childId of unit.childrenIds) {
            const child = findUnitById(childId);
            if (child) {
                graphHTML += createTreeNode(child, 'child');
            }
        }
    } else {
        graphHTML += '<span class="no-data">Немає дітей</span>';
    }
    graphHTML += '</div></div>';
    
    // Брати/сестри (якщо є батьки)
    if (mother || father) {
        const siblings = [];
        const parentIds = [mother?.id, father?.id].filter(Boolean);
        
        for (const u of [...units, ...deadUnits]) {
            if (u.id === unit.id) continue;
            if (parentIds.includes(u.motherId) || parentIds.includes(u.fatherId)) {
                siblings.push(u);
            }
        }
        
        if (siblings.length > 0) {
            graphHTML += '<div class="tree-section"><h5>👫 Брати/Сестри</h5><div class="nodes">';
            for (const sibling of siblings.slice(0, 10)) {
                graphHTML += createTreeNode(sibling, 'sibling');
            }
            if (siblings.length > 10) {
                graphHTML += `<span class="no-data">...та ще ${siblings.length - 10}</span>`;
            }
            graphHTML += '</div></div>';
        }
    }
    
    graphContainer.innerHTML = graphHTML;
    
    // Додаємо обробники кліків на вузли
    graphContainer.querySelectorAll('.tree-node').forEach(node => {
        node.addEventListener('click', () => {
            const id = node.dataset.unitId;
            document.getElementById('unitSelector').value = id;
            displayFamilyTree(id);
        });
    });
}

/**
 * Створити HTML для вузла дерева
 */
function createTreeNode(unit, relation) {
    const info = unit.getInfo();
    const genderClass = unit.gender === 'male' ? 'male' : 'female';
    const deadClass = unit.alive ? '' : 'dead';
    const gender = unit.gender === 'male' ? '♂' : '♀';
    
    return `
        <div class="tree-node ${genderClass} ${deadClass}" data-unit-id="${unit.id}">
            <div class="node-name">${gender} ${unit.name.firstName}</div>
            <div class="node-info">${unit.name.surname}</div>
            <div class="node-info">Gen${info.generation} | ${unit.alive ? '🟢' : '💀'}</div>
        </div>
    `;
}

// p5.js instance mode для ES modules
const sketch = (p) => {
    /**
     * Ініціалізація симуляції
     */
    p.setup = () => {
        // Створення полотна з урахуванням sidebar
        const canvasWidth = getCanvasWidth();
        const canvas = p.createCanvas(canvasWidth, p.windowHeight);
        canvas.parent('canvas-container');
        
        // Ініціалізація шуму
        noiseManager = new NoiseManager();
        
        // Створення початкових юнітів
        initializeUnits();
        
        // Підключення UI елементів
        setupUI();
        
        // Ініціалізація логу
        initLogScroll();
        
        // Налаштування рендерингу
        p.frameRate(60);
        p.colorMode(p.HSB, 360, 100, 100, 100);
        
        // Початковий лог
        addLogEntry('mutation', '🚀 Симуляція запущена!');
    };
    
    /**
     * Головний цикл рендерингу
     */
    p.draw = () => {
        // Фон
        p.background(220, 10, 15);
        
        // Відображення рельєфу (завжди якщо увімкнено)
        if (showTerrain) {
            drawTerrain();
        }
        
        // Визначаємо актуальну швидкість симуляції
        // Сповільнюємо при наведенні на об'єкт для зручності перегляду
        let actualSpeed = config.simSpeed;
        if (hoveredUnit || hoveredAnimal || hoveredPlant) {
            actualSpeed = Math.min(actualSpeed, 0.4); // Максимум 0.4x при наведенні
        }
        
        // Якщо на паузі - тільки рендеримо
        if (!isPaused) {
            // Оновлення часу з урахуванням швидкості симуляції
            const time = totalFrames;
            
            // Для дробових швидкостей використовуємо накопичувач
            speedAccumulator += actualSpeed;
            
            // Виконуємо ітерації поки накопичувач >= 1
            while (speedAccumulator >= 1) {
                speedAccumulator -= 1;
                totalFrames++;
                
                // Спавн рослин
                if (Math.random() < config.plantSpawnRate) {
                    spawnPlant();
                }
                
                // Спавн дерев
                if (Math.random() < config.treeSpawnRate) {
                    spawnTree();
                }
                
                // Спавн тварин
                if (Math.random() < config.animalSpawnRate) {
                    spawnAnimal();
                }
                
                // Оновлення рослин
                updatePlants();
                
                // Оновлення тварин
                updateAnimals(totalFrames);
                
                // Оновлення юнітів
                updateUnits(totalFrames);
                
                // Розмноження
                handleReproduction(totalFrames);
            }
            
            // Природний відбір (якщо перенаселення)
            naturalSelection();
        }
        
        // Рендеринг (завжди)
        drawPlants();
        drawAnimals();
        drawUnits();
        
        // Перевірка наведення миші
        checkHover();
        
        // Малювання родинних ліній (перед tooltip)
        if (hoveredUnit) {
            drawFamilyLines(hoveredUnit);
        }
        
        // Відображення tooltip
        if (hoveredUnit) {
            drawUnitTooltip(hoveredUnit);
        } else if (hoveredAnimal) {
            drawAnimalTooltip(hoveredAnimal);
        } else if (hoveredPlant) {
            drawPlantTooltip(hoveredPlant);
        }
        
        // Відображення індикатора паузи
        if (isPaused) {
            drawPauseOverlay();
        }
        
        // Оновлення статистики UI
        updateStats();
    };
    
    /**
     * Малювання родинних ліній при наведенні на юніта
     */
    function drawFamilyLines(unit) {
        p.colorMode(p.RGB);
        
        // Знаходимо батьків (живих або мертвих)
        const mother = findUnitById(unit.motherId, true);
        const father = findUnitById(unit.fatherId, true);
        
        // Знаходимо дітей
        const children = [];
        for (const childId of unit.childrenIds) {
            const child = findUnitById(childId, true);
            if (child) children.push(child);
        }
        
        // Знаходимо партнера (пошук юніта з яким є спільні діти)
        const partners = new Set();
        for (const childId of unit.childrenIds) {
            const child = findUnitById(childId, true);
            if (child) {
                // Знаходимо іншого батька
                const otherParentId = child.motherId === unit.id ? child.fatherId : child.motherId;
                if (otherParentId) {
                    const partner = findUnitById(otherParentId, true);
                    if (partner && partner.id !== unit.id) {
                        partners.add(partner);
                    }
                }
            }
        }
        
        // Малюємо лінії до батьків (сірі)
        if (mother) {
            drawFamilyLine(unit, mother, 'parent', !mother.alive);
        }
        if (father) {
            drawFamilyLine(unit, father, 'parent', !father.alive);
        }
        
        // Малюємо лінії до дітей (зелені)
        for (const child of children) {
            drawFamilyLine(unit, child, 'child', !child.alive);
        }
        
        // Малюємо лінії до партнерів (рожеві)
        for (const partner of partners) {
            drawFamilyLine(unit, partner, 'partner', !partner.alive);
        }
        
        p.colorMode(p.HSB, 360, 100, 100, 100);
    }
    
    /**
     * Малювання окремої лінії зв'язку
     * @param {boolean} isDead - чи ціль мертва
     */
    function drawFamilyLine(from, to, type, isDead = false) {
        let color;
        let weight;
        let dashPattern = null;
        
        // Визначаємо позицію цілі (якщо мертва - позиція смерті)
        const targetX = isDead && to.deathPosition ? to.deathPosition.x : to.x;
        const targetY = isDead && to.deathPosition ? to.deathPosition.y : to.y;
        
        switch (type) {
            case 'parent':
                // Сіра лінія до батьків
                color = isDead ? [100, 100, 100, 120] : [150, 150, 150, 180];
                weight = 2;
                dashPattern = [5, 5]; // Пунктирна
                break;
            case 'child':
                // Зелена лінія до дітей
                color = isDead ? [60, 150, 60, 150] : [100, 220, 100, 200];
                weight = 2.5;
                break;
            case 'partner':
                // Рожева лінія до партнера
                color = isDead ? [180, 100, 140, 150] : [255, 150, 200, 200];
                weight = 3;
                break;
        }
        
        p.stroke(color[0], color[1], color[2], color[3]);
        p.strokeWeight(weight);
        
        // Пунктир для батьків або мертвих
        if (dashPattern || isDead) {
            p.drawingContext.setLineDash(dashPattern || [3, 3]);
        } else {
            p.drawingContext.setLineDash([]);
        }
        
        // Лінія
        p.line(from.x, from.y, targetX, targetY);
        
        // Скидаємо пунктир
        p.drawingContext.setLineDash([]);
        
        // Якщо мертвий - малюємо ☠️ на місці смерті
        if (isDead) {
            p.noStroke();
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(16);
            p.text('☠️', targetX, targetY);
        }
        // Мітка на кінці лінії
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        
        p.noStroke();
        p.fill(color[0], color[1], color[2], color[3]);
        
        // Символ на середині лінії
        const size = 8;
        if (type === 'parent') {
            // Кружок для батьків
            p.ellipse(midX, midY, size, size);
        } else if (type === 'child') {
            // Стрілка до дитини
            const angle = Math.atan2(to.y - from.y, to.x - from.x);
            p.push();
            p.translate(to.x - Math.cos(angle) * (to.genome?.size || 10 + 5), 
                       to.y - Math.sin(angle) * (to.genome?.size || 10 + 5));
            p.rotate(angle);
            p.triangle(0, 0, -10, -5, -10, 5);
            p.pop();
        } else if (type === 'partner') {
            // Сердечко для партнера
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(14);
            p.text('💕', midX, midY);
        }
        
        p.noStroke();
    }
    
    /**
     * Відображення індикатора паузи
     */
    function drawPauseOverlay() {
        p.colorMode(p.RGB);
        p.fill(0, 0, 0, 100);
        p.noStroke();
        p.rect(0, 0, p.width, p.height);
        
        // Іконка паузи
        p.fill(255, 255, 255, 200);
        const centerX = p.width / 2;
        const centerY = p.height / 2;
        const barWidth = 20;
        const barHeight = 60;
        const gap = 15;
        
        p.rect(centerX - gap - barWidth, centerY - barHeight / 2, barWidth, barHeight, 5);
        p.rect(centerX + gap, centerY - barHeight / 2, barWidth, barHeight, 5);
        
        // Текст
        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(24);
        p.fill(255, 255, 255, 180);
        p.text('ПАУЗА', centerX, centerY + 60);
        p.textSize(14);
        p.fill(255, 255, 255, 120);
        p.text('Натисніть SPACE або кнопку для продовження', centerX, centerY + 90);
        
        p.colorMode(p.HSB, 360, 100, 100, 100);
    }
    
    /**
     * Адаптація до зміни розміру вікна
     */
    p.windowResized = () => {
        const canvasWidth = getCanvasWidth();
        p.resizeCanvas(canvasWidth, p.windowHeight);
    };
    
    /**
     * Створення початкових юнітів
     */
    function initializeUnits() {
        units = [];
        plants = [];
        animals = [];
        deadUnits = [];
        logEntries = [];
        updateLogDisplay();
        
        const padding = config.boundaryPadding;
        
        // Створюємо кілька "племен" з схожими геномами для кращого парування
        const numTribes = Math.max(2, Math.floor(config.initialUnits / 15)); // 2-20 племен
        const unitsPerTribe = Math.ceil(config.initialUnits / numTribes);
        
        for (let tribe = 0; tribe < numTribes; tribe++) {
            // Базовий геном для племені
            const baseGenome = Unit.createBaseGenome(p);
            // Базовий колір для племені (кожне плем'я має свій колір)
            baseGenome.hue = (tribe * (360 / numTribes) + p.random(-20, 20) + 360) % 360;
            
            // Позиція племені (групуються в різних частинах екрану) - шукаємо прохідну
            let tribeX, tribeY, terrain;
            let attempts = 0;
            do {
                tribeX = padding + (p.width - 2 * padding) * ((tribe % 4) / 3 + p.random(-0.1, 0.1));
                tribeY = padding + (p.height - 2 * padding) * (Math.floor(tribe / 4) / Math.ceil(numTribes / 4) + p.random(-0.1, 0.1));
                terrain = getTerrainAt(tribeX, tribeY);
                attempts++;
            } while (!terrain.passable && attempts < 20);
            
            for (let i = 0; i < unitsPerTribe && units.length < config.initialUnits; i++) {
                // Невелика варіація від базового геному (20-40%)
                const genome = new Unit(0, 0, null, noiseManager, p).createRandomGenome(baseGenome, 0.3);
                
                // Позиція поруч з центром племені - шукаємо прохідну
                let x, y, unitTerrain;
                let unitAttempts = 0;
                do {
                    x = p.constrain(tribeX + p.random(-80, 80), padding, p.width - padding);
                    y = p.constrain(tribeY + p.random(-80, 80), padding, p.height - padding);
                    unitTerrain = getTerrainAt(x, y);
                    unitAttempts++;
                } while (!unitTerrain.passable && unitAttempts < 15);
                
                if (unitTerrain.passable) {
                    units.push(new Unit(x, y, genome, noiseManager, p));
                }
            }
        }
        
        // Створюємо початкові рослини
        for (let i = 0; i < config.maxPlants * 0.5; i++) {
            spawnPlant();
        }
        
        // Створюємо початкових тварин
        for (let i = 0; i < config.maxAnimals * 0.3; i++) {
            spawnAnimal();
        }
        
        addLogEntry('mutation', `🚀 Створено ${units.length} юнітів, ${plants.length} рослин, ${animals.length} тварин`);
    }
    
    /**
     * Спавн нової рослини з урахуванням рельєфу
     */
    function spawnPlant() {
        if (plants.length >= config.maxPlants) return;
        
        const padding = config.boundaryPadding;
        
        // Пробуємо знайти прохідну позицію
        let x, y, terrain;
        let attempts = 0;
        do {
            x = p.random(padding, p.width - padding);
            y = p.random(padding, p.height - padding);
            terrain = getTerrainAt(x, y);
            attempts++;
        } while (!terrain.passable && attempts < 30);
        
        if (!terrain.passable) return;
        
        // Визначаємо тип рослини залежно від біому
        let plantType = null;
        const rand = Math.random();
        
        switch (terrain.biome) {
            case 'sand':
                plantType = rand < 0.7 ? PlantType.CACTUS : PlantType.GRASS;
                break;
            case 'forest':
                if (rand < 0.3) plantType = PlantType.MUSHROOM;
                else if (rand < 0.5) plantType = PlantType.BERRY;
                else plantType = PlantType.GRASS;
                break;
            case 'grass':
                if (rand < 0.4) plantType = PlantType.FLOWER;
                else if (rand < 0.7) plantType = PlantType.GRASS;
                else plantType = PlantType.BERRY;
                break;
            case 'hills':
                plantType = rand < 0.5 ? PlantType.GRASS : PlantType.FLOWER;
                break;
            default:
                plantType = PlantType.GRASS;
        }
        
        const plant = new Plant(x, y, plantType, p);
        
        // Випадково додаємо вірус (5% шанс)
        if (Math.random() < 0.05) {
            const virusTypes = Object.values(VirusType).filter(v => v !== null);
            const virusType = virusTypes[Math.floor(Math.random() * virusTypes.length)];
            plant.addVirus({
                type: virusType,
                targetType: Math.random() < 0.5 ? 'units' : 'animals',
                strength: 0.5 + Math.random() * 0.5
            });
        }
        
        plants.push(plant);
    }
    
    /**
     * Спавн нової тварини з урахуванням рельєфу
     */
    function spawnAnimal() {
        if (animals.length >= config.maxAnimals) return;
        
        const padding = config.boundaryPadding;
        
        // Пробуємо знайти прохідну позицію
        let x, y, terrain;
        let attempts = 0;
        do {
            x = p.random(padding, p.width - padding);
            y = p.random(padding, p.height - padding);
            terrain = getTerrainAt(x, y);
            attempts++;
        } while (!terrain.passable && attempts < 30);
        
        if (!terrain.passable) return;
        
        // Випадковий вид
        const species = Object.values(AnimalSpecies);
        const randomSpecies = species[Math.floor(Math.random() * species.length)];
        
        const animal = new Animal(x, y, randomSpecies, noiseManager, p);
        
        // Випадково додаємо вірус (3% шанс)
        if (Math.random() < 0.03) {
            const virusTypes = Object.values(VirusType).filter(v => v !== null);
            const virusType = virusTypes[Math.floor(Math.random() * virusTypes.length)];
            animal.addVirus({
                type: virusType,
                targetType: Math.random() < 0.3 ? 'all' : (Math.random() < 0.5 ? 'units' : 'animals'),
                strength: 0.5 + Math.random() * 0.5
            });
        }
        
        animals.push(animal);
    }
    
    /**
     * Спавн нового дерева
     */
    function spawnTree() {
        const treeCount = plants.filter(p => p.type === PlantType.TREE).length;
        if (treeCount >= config.maxTrees) return;
        
        const padding = config.boundaryPadding;
        const x = p.random(padding, p.width - padding);
        const y = p.random(padding, p.height - padding);
        
        const tree = new Plant(x, y, PlantType.TREE, p);
        plants.push(tree);
    }
    
    /**
     * Допоміжна функція для синхронізації слайдера та числового поля
     */
    function syncSliderAndNumber(sliderId, numberId, callback) {
        const slider = document.getElementById(sliderId);
        const number = document.getElementById(numberId);
        
        if (!slider || !number) return;
        
        slider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            number.value = value;
            if (callback) callback(value);
        });
        
        number.addEventListener('input', (e) => {
            let value = parseFloat(e.target.value) || 0;
            value = Math.max(parseFloat(slider.min), Math.min(parseFloat(slider.max), value));
            slider.value = value;
            number.value = value;
            if (callback) callback(value);
        });
    }
    
    /**
     * Налаштування UI елементів
     */
    function setupUI() {
        // ===== ГОЛОВНА ПАНЕЛЬ =====
        
        // Simulation Speed slider (1-100 → 0.1x - 10x)
        const simSpeedSlider = document.getElementById('simSpeed');
        const simSpeedValue = document.getElementById('simSpeedValue');
        simSpeedSlider.addEventListener('input', (e) => {
            const rawValue = parseInt(e.target.value);
            // Конвертуємо 1-100 у 0.1-10
            config.simSpeed = rawValue / 10;
            simSpeedValue.textContent = `${config.simSpeed.toFixed(1)}x`;
        });
        // Ініціалізуємо значення
        config.simSpeed = 1;
        simSpeedValue.textContent = '1.0x';
        
        // ===== SETTINGS MODAL =====
        const settingsModal = document.getElementById('settingsModal');
        const openSettingsBtn = document.getElementById('openSettings');
        const closeSettingsBtn = document.getElementById('closeSettings');
        const applySettingsBtn = document.getElementById('applySettings');
        const resetSettingsBtn = document.getElementById('resetSettings');
        
        // Відкриття/закриття модального вікна налаштувань
        openSettingsBtn.addEventListener('click', () => {
            updateSettingsUI(); // Оновлюємо значення при відкритті
            settingsModal.classList.remove('hidden');
        });
        
        closeSettingsBtn.addEventListener('click', () => {
            settingsModal.classList.add('hidden');
        });
        
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) {
                settingsModal.classList.add('hidden');
            }
        });
        
        // Синхронізація слайдерів і числових полів
        syncSliderAndNumber('initialUnits', 'initialUnitsNum', (v) => config.initialUnits = v);
        syncSliderAndNumber('maxPopulation', 'maxPopulationNum', (v) => config.maxPopulation = v);
        syncSliderAndNumber('boundaryPadding', 'boundaryPaddingNum', (v) => config.boundaryPadding = v);
        syncSliderAndNumber('mutationStrength', 'mutationStrengthNum', (v) => config.mutationStrength = v / 100);
        syncSliderAndNumber('reproCost', 'reproCostNum', (v) => config.reproCost = v);
        syncSliderAndNumber('maxPlants', 'maxPlantsNum', (v) => config.maxPlants = v);
        syncSliderAndNumber('maxAnimals', 'maxAnimalsNum', (v) => config.maxAnimals = v);
        syncSliderAndNumber('maxTrees', 'maxTreesNum', (v) => config.maxTrees = v);
        
        // Чекбокс рельєфу
        const showTerrainCheck = document.getElementById('showTerrainCheck');
        if (showTerrainCheck) {
            showTerrainCheck.checked = showTerrain;
            showTerrainCheck.addEventListener('change', (e) => {
                showTerrain = e.target.checked;
            });
        }
        
        // Кнопка застосування
        applySettingsBtn.addEventListener('click', () => {
            settingsModal.classList.add('hidden');
            addLogEntry('mutation', '⚙️ Налаштування застосовано');
        });
        
        // Кнопка скидання до значень за замовчуванням
        resetSettingsBtn.addEventListener('click', () => {
            config.initialUnits = 12;
            config.maxPopulation = 200;
            config.boundaryPadding = 80;
            config.mutationStrength = 0.15;
            config.reproCost = 45;
            config.maxPlants = 50;
            config.maxAnimals = 30;
            config.maxTrees = 20;
            showTerrain = true;
            updateSettingsUI();
            addLogEntry('mutation', '🔄 Налаштування скинуто');
        });
        
        // Family Tree Modal
        const openFamilyTreeBtn = document.getElementById('openFamilyTree');
        const familyTreeModal = document.getElementById('familyTreeModal');
        const closeFamilyTreeBtn = document.getElementById('closeFamilyTree');
        const unitSelector = document.getElementById('unitSelector');
        const refreshUnitListBtn = document.getElementById('refreshUnitList');
        
        openFamilyTreeBtn.addEventListener('click', () => {
            familyTreeModal.classList.remove('hidden');
            updateUnitSelector();
        });
        
        closeFamilyTreeBtn.addEventListener('click', () => {
            familyTreeModal.classList.add('hidden');
        });
        
        familyTreeModal.addEventListener('click', (e) => {
            if (e.target === familyTreeModal) {
                familyTreeModal.classList.add('hidden');
            }
        });
        
        unitSelector.addEventListener('change', (e) => {
            displayFamilyTree(e.target.value);
        });
        
        refreshUnitListBtn.addEventListener('click', () => {
            updateUnitSelector();
        });
        
        // Pause button
        const pauseBtn = document.getElementById('pauseBtn');
        pauseBtn.addEventListener('click', () => {
            isPaused = !isPaused;
            pauseBtn.textContent = isPaused ? '▶️ Продовжити' : '⏸️ Пауза';
            addLogEntry('mutation', isPaused ? '⏸️ Симуляція на паузі' : '▶️ Симуляція продовжена');
        });
        
        // Export button
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.addEventListener('click', () => {
            exportSimulation();
        });
        
        // Import button and file input
        const importBtn = document.getElementById('importBtn');
        const importFile = document.getElementById('importFile');
        
        importBtn.addEventListener('click', () => {
            importFile.click();
        });
        
        importFile.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                importSimulation(e.target.files[0]);
                e.target.value = ''; // Reset для повторного вибору
            }
        });
        
        // Reset button
        const resetBtn = document.getElementById('resetBtn');
        resetBtn.addEventListener('click', () => {
            initializeUnits();
            addLogEntry('mutation', '🔄 Симуляція перезапущена!');
        });
        
        // Клавіша SPACE для паузи, T для рельєфу
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
            
            if (e.code === 'Space') {
                e.preventDefault();
                isPaused = !isPaused;
                pauseBtn.textContent = isPaused ? '▶️ Продовжити' : '⏸️ Пауза';
            }
            
            if (e.code === 'KeyT') {
                showTerrain = !showTerrain;
                const showTerrainCheck = document.getElementById('showTerrainCheck');
                if (showTerrainCheck) showTerrainCheck.checked = showTerrain;
            }
        });
    }
    
    /**
     * Оновлення UI налаштувань з поточних значень config
     */
    function updateSettingsUI() {
        // Слайдери та числові поля
        const updateField = (sliderId, numberId, value) => {
            const slider = document.getElementById(sliderId);
            const number = document.getElementById(numberId);
            if (slider) slider.value = value;
            if (number) number.value = value;
        };
        
        updateField('initialUnits', 'initialUnitsNum', config.initialUnits);
        updateField('maxPopulation', 'maxPopulationNum', config.maxPopulation);
        updateField('boundaryPadding', 'boundaryPaddingNum', config.boundaryPadding);
        updateField('mutationStrength', 'mutationStrengthNum', Math.round(config.mutationStrength * 100));
        updateField('reproCost', 'reproCostNum', config.reproCost);
        updateField('maxPlants', 'maxPlantsNum', config.maxPlants);
        updateField('maxAnimals', 'maxAnimalsNum', config.maxAnimals);
        updateField('maxTrees', 'maxTreesNum', config.maxTrees);
        
        // Чекбокс рельєфу
        const showTerrainCheck = document.getElementById('showTerrainCheck');
        if (showTerrainCheck) showTerrainCheck.checked = showTerrain;
    }
    
    /**
     * Експорт симуляції в JSON файл
     */
    function exportSimulation() {
        const saveData = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            totalFrames: totalFrames,
            config: { ...config },
            units: units.map(u => serializeUnit(u)),
            deadUnits: deadUnits.slice(0, 100).map(u => serializeUnit(u)), // Останні 100 мертвих
            logEntries: logEntries.slice(0, 50) // Останні 50 логів
        };
        
        const json = JSON.stringify(saveData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `simulation_${new Date().toISOString().slice(0, 10)}_gen${Math.max(...units.map(u => u.generation), 0)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        addLogEntry('mutation', `💾 Експортовано ${units.length} юнітів`);
    }
    
    /**
     * Серіалізація юніта для збереження
     */
    function serializeUnit(unit) {
        return {
            id: unit.id,
            x: unit.x,
            y: unit.y,
            vx: unit.vx,
            vy: unit.vy,
            angle: unit.angle,
            seedX: unit.seedX,
            seedY: unit.seedY,
            seedT: unit.seedT,
            genome: { ...unit.genome },
            gender: unit.gender,
            name: { ...unit.name },
            motherId: unit.motherId,
            fatherId: unit.fatherId,
            childrenIds: [...unit.childrenIds],
            viruses: unit.viruses.map(v => ({ ...v })),
            energy: unit.energy,
            maxEnergy: unit.maxEnergy,
            maxLifespan: unit.maxLifespan,
            lifespan: unit.lifespan,
            age: unit.age,
            generation: unit.generation,
            alive: unit.alive,
            eyeOffset: unit.eyeOffset,
            blinkTimer: unit.blinkTimer,
            attackCooldown: unit.attackCooldown
        };
    }
    
    /**
     * Імпорт симуляції з JSON файлу
     */
    function importSimulation(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const saveData = JSON.parse(e.target.result);
                
                if (!saveData.version || !saveData.units) {
                    throw new Error('Невірний формат файлу');
                }
                
                // Відновлення конфігурації
                if (saveData.config) {
                    Object.assign(config, saveData.config);
                    // Оновлення UI слайдерів
                    updateUIFromConfig();
                }
                
                // Відновлення кадрів
                totalFrames = saveData.totalFrames || 0;
                
                // Відновлення юнітів
                units = saveData.units.map(data => deserializeUnit(data));
                
                // Відновлення мертвих
                deadUnits = (saveData.deadUnits || []).map(data => deserializeUnit(data));
                
                // Відновлення логів
                logEntries = saveData.logEntries || [];
                updateLogDisplay();
                
                addLogEntry('mutation', `📂 Імпортовано ${units.length} юнітів (Gen ${Math.max(...units.map(u => u.generation), 0)})`);
                
            } catch (err) {
                console.error('Import error:', err);
                addLogEntry('death', `❌ Помилка імпорту: ${err.message}`);
            }
        };
        
        reader.readAsText(file);
    }
    
    /**
     * Десеріалізація юніта
     */
    function deserializeUnit(data) {
        const unit = new Unit(data.x, data.y, data.genome, noiseManager, p, data.gender, data.viruses, {
            motherId: data.motherId,
            fatherId: data.fatherId,
            fatherFirstName: null,
            surname: data.name?.surname
        });
        
        // Відновлення всіх властивостей
        unit.id = data.id;
        unit.vx = data.vx || 0;
        unit.vy = data.vy || 0;
        unit.angle = data.angle || 0;
        unit.seedX = data.seedX || Math.random() * 10000;
        unit.seedY = data.seedY || Math.random() * 10000;
        unit.seedT = data.seedT || Math.random() * 10000;
        unit.name = data.name || unit.name;
        unit.childrenIds = data.childrenIds || [];
        unit.energy = data.energy;
        unit.maxEnergy = data.maxEnergy;
        unit.maxLifespan = data.maxLifespan;
        unit.lifespan = data.lifespan;
        unit.age = data.age;
        unit.generation = data.generation;
        unit.alive = data.alive;
        unit.eyeOffset = data.eyeOffset || Math.random() * 0.3 + 0.2;
        unit.blinkTimer = data.blinkTimer || 0;
        unit.attackCooldown = data.attackCooldown || 0;
        
        return unit;
    }
    
    /**
     * Оновлення UI слайдерів з конфігурації
     */
    function updateUIFromConfig() {
        document.getElementById('simSpeed').value = config.simSpeed;
        document.getElementById('simSpeedValue').textContent = `${config.simSpeed}x`;
        
        document.getElementById('boundaryPadding').value = config.boundaryPadding;
        document.getElementById('boundaryPaddingValue').textContent = config.boundaryPadding;
        
        document.getElementById('initialUnits').value = config.initialUnits;
        document.getElementById('initialUnitsValue').textContent = config.initialUnits;
        
        document.getElementById('mutationStrength').value = Math.round(config.mutationStrength * 100);
        document.getElementById('mutationStrengthValue').textContent = config.mutationStrength.toFixed(2);
        
        document.getElementById('reproCost').value = config.reproCost;
        document.getElementById('reproCostValue').textContent = config.reproCost;
        
        document.getElementById('maxPopulation').value = config.maxPopulation;
        document.getElementById('maxPopulationValue').textContent = config.maxPopulation;
    }
    
    /**
     * Оновлення всіх юнітів
     */
    function updateUnits(time) {
        const previousCount = units.length;
        const padding = config.boundaryPadding;
        
        for (let unit of units) {
            const wasAlive = unit.alive;
            const previousEnergy = unit.energy;
            
            unit.update(time, p.width - padding, p.height - padding, units, padding, plants, animals);
            
            // Логування смертей
            if (wasAlive && !unit.alive) {
                const gender = unit.gender === 'male' ? '♂' : '♀';
                const gen = unit.generation;
                const name = unit.name.firstName;
                
                // Зберігаємо позицію смерті
                unit.deathPosition = { x: unit.x, y: unit.y };
                
                // Зберігаємо мертвого для родоводу
                deadUnits.unshift(unit);
                if (deadUnits.length > MAX_DEAD_UNITS) {
                    deadUnits.pop();
                }
                
                if (unit.killedBy) {
                    // Вбито іншим юнітом
                    const killerGender = unit.killedBy.gender === 'male' ? '♂' : '♀';
                    addLogEntry('kill', `☠️ ${unit.killedBy.name.firstName} вбив ${name}`);
                } else if (unit.lifespan <= 0) {
                    addLogEntry('death', `💀 ${name} ${gender} помер від старості`);
                } else if (unit.energy <= 0) {
                    addLogEntry('death', `💀 ${name} ${gender} помер від голоду`);
                }
            }
            
            // Логування атак (якщо значно втратив енергію)
            if (unit.alive && unit.attackTarget && unit.attackCooldown === Math.floor(60 / (0.5 + unit.genome.speed * 0.5)) - 1) {
                const attackerGender = unit.gender === 'male' ? '♂' : '♀';
                const targetGender = unit.attackTarget.gender === 'male' ? '♂' : '♀';
                addLogEntry('attack', `⚔️ ${attackerGender} Gen${unit.generation} атакує ${targetGender} Gen${unit.attackTarget.generation}`);
            }
        }
        
        // Видалення мертвих юнітів
        units = units.filter(unit => unit.alive);
    }
    
    /**
     * Оновлення всіх рослин
     */
    function updatePlants() {
        for (let plant of plants) {
            plant.update();
        }
        
        // Видалення мертвих рослин
        plants = plants.filter(plant => plant.alive);
    }
    
    /**
     * Оновлення всіх тварин
     */
    function updateAnimals(time) {
        const padding = config.boundaryPadding;
        
        for (let animal of animals) {
            const wasAlive = animal.alive;
            
            animal.update(time, p.width - padding, p.height - padding, plants, animals, units, padding);
            
            // Логування смертей тварин
            if (wasAlive && !animal.alive) {
                const info = AnimalInfo[animal.species];
                addLogEntry('death', `🐾 ${info.emoji} ${info.name} загинув`);
            }
        }
        
        // Видалення мертвих тварин
        animals = animals.filter(animal => animal.alive);
    }
    
    /**
     * Рендеринг всіх рослин
     */
    function drawPlants() {
        for (let plant of plants) {
            plant.draw();
        }
    }
    
    /**
     * Рендеринг всіх тварин
     */
    function drawAnimals() {
        for (let animal of animals) {
            animal.draw();
        }
    }
    
    /**
     * Рендеринг всіх юнітів
     */
    function drawUnits() {
        for (let unit of units) {
            unit.draw();
        }
    }
    
    /**
     * Перевірка наведення миші на юніта, тварину або рослину
     */
    function checkHover() {
        hoveredUnit = null;
        hoveredAnimal = null;
        hoveredPlant = null;
        
        // Спочатку перевіряємо юнітів (найвищий пріоритет)
        for (let unit of units) {
            if (unit.isMouseOver(p.mouseX, p.mouseY)) {
                hoveredUnit = unit;
                return;
            }
        }
        
        // Потім тварин
        for (let animal of animals) {
            if (animal.isMouseOver(p.mouseX, p.mouseY)) {
                hoveredAnimal = animal;
                return;
            }
        }
        
        // Потім рослини
        for (let plant of plants) {
            if (plant.isMouseOver(p.mouseX, p.mouseY)) {
                hoveredPlant = plant;
                return;
            }
        }
    }
    
    /**
     * Відображення tooltip з характеристиками юніта
     */
    function drawUnitTooltip(unit) {
        const info = unit.getInfo();
        
        // Розміри tooltip
        const padding = 10;
        const lineHeight = 16;
        const lines = [
            `📛 ${info.fullName}`,
            `${info.gender} | ${info.phase} | ID#${info.id}`,
            `${info.currentAction}`,
            `─────────────────`,
            `⚡ Енергія: ${info.energy}/${info.maxEnergy}`,
            `🍖 Голод: ${info.hunger}/${info.maxHunger}`,
            `💀 Життя: ${info.lifespan}%`,
            `🧬 Покоління: ${info.generation}`,
            `⏱️ Вік: ${info.age}с`,
            `👶 Дітей: ${info.childrenCount}`,
            `─────────────────`,
            `🧠 Інтелект: ${info.intelligence}%`,
            `${info.monogamous}`,
            `🤝 Допомога: ${info.helpfulness}%`,
            `─────────────────`,
            `🔧 Зброя: ${info.weapon}`,
            `📦 Ресурси: ${info.resources}`,
            `─────────────────`,
            `📏 Розмір: ${info.size}`,
            `💨 Швидкість: ${info.speed}`,
            `👁️ Сприйняття: ${info.sensing}`,
            `😠 Агресія: ${info.aggression}%`,
            `💪 Сила: ${info.strength}%`,
            `🛡️ Витривалість: ${info.endurance}%`,
            `─────────────────`,
            `⚔️ Шкода: ${info.attackDamage}`,
            `🛡️ Захист: ${info.damageReduction}%`
        ];
        
        // Додаємо інформацію про віруси
        if (info.viruses && info.viruses.length > 0) {
            lines.push(`─────────────────`);
            lines.push(`🦠 ВІРУСИ (${info.activeVirusCount} акт / ${info.carrierVirusCount} нос):`);
            for (const virus of info.viruses) {
                lines.push(`  ${virus}`);
            }
        }
        
        drawTooltipBox(lines);
    }
    
    /**
     * Відображення tooltip для тварини
     */
    function drawAnimalTooltip(animal) {
        const info = animal.getInfo();
        
        const lines = [
            `${info.emoji} ${info.name}`,
            `${info.type}`,
            `─────────────────`,
            `❤️ Здоров'я: ${info.health}/${info.maxHealth}`,
            `🍖 Голод: ${info.hunger}/100`,
            `⚔️ Шкода: ${info.damage}`,
            `💨 Швидкість: ${info.speed}`,
            `⏱️ Вік: ${info.age}с`
        ];
        
        if (info.viruses > 0) {
            lines.push(`─────────────────`);
            lines.push(`🦠 Вірусів: ${info.viruses}`);
        }
        
        drawTooltipBox(lines);
    }
    
    /**
     * Відображення tooltip для рослини
     */
    function drawPlantTooltip(plant) {
        const info = plant.getInfo();
        
        const lines = [
            `${info.emoji} ${info.name}`,
            `${info.mature}`,
            `─────────────────`,
            `⚡ Енергія: ${info.energy}`,
            `☠️ Отрута: ${info.poison}`,
            `⏱️ Вік: ${info.age}с`
        ];
        
        if (info.viruses > 0) {
            lines.push(`─────────────────`);
            lines.push(`🦠 Вірусів: ${info.viruses}`);
        }
        
        drawTooltipBox(lines);
    }
    
    /**
     * Загальна функція малювання tooltip
     */
    function drawTooltipBox(lines) {
        const padding = 10;
        const lineHeight = 16;
        
        const tooltipWidth = 200;
        const tooltipHeight = lines.length * lineHeight + padding * 2;
        
        // Позиція tooltip (поруч з курсором, не виходить за межі)
        let tx = p.mouseX + 15;
        let ty = p.mouseY + 15;
        
        if (tx + tooltipWidth > p.width) {
            tx = p.mouseX - tooltipWidth - 15;
        }
        if (ty + tooltipHeight > p.height) {
            ty = p.mouseY - tooltipHeight - 15;
        }
        
        // Фон tooltip
        p.colorMode(p.RGB);
        p.fill(20, 20, 35, 240);
        p.stroke(100, 100, 120);
        p.strokeWeight(1);
        p.rect(tx, ty, tooltipWidth, tooltipHeight, 8);
        
        // Текст
        p.fill(255);
        p.noStroke();
        p.textSize(12);
        p.textAlign(p.LEFT, p.TOP);
        
        for (let i = 0; i < lines.length; i++) {
            // Колір заголовків
            if (i === 0) {
                // ПІБ - золотий колір
                p.fill(255, 215, 0);
                p.textSize(11);
            } else if (i === 1) {
                // Стать та фаза
                p.fill(100, 200, 255);
                p.textSize(12);
            } else if (lines[i].includes('───')) {
                p.fill(80, 80, 100);
            } else if (lines[i].includes('ВІРУСИ')) {
                p.fill(0, 230, 118); // Зелений для вірусів
            } else if (lines[i].startsWith('  ')) {
                // Рядки вірусів з відступом
                if (lines[i].includes('носій')) {
                    p.fill(255, 235, 59); // Жовтий для носіїв
                } else {
                    p.fill(255, 82, 82); // Червоний для активних
                }
            } else {
                p.fill(220, 220, 230);
            }
            p.text(lines[i], tx + padding, ty + padding + i * lineHeight);
        }
        
        // Повертаємо HSB режим
        p.colorMode(p.HSB, 360, 100, 100, 100);
    }
    
    /**
     * Обробка розмноження юнітів
     */
    function handleReproduction(time) {
        // Обмеження частоти розмноження
        if (p.frameCount % 10 !== 0) return;
        if (units.length >= config.maxPopulation) return;
        
        const newUnits = [];
        
        // Розділити юнітів за статтю (тільки ті, що можуть розмножуватись)
        const males = units.filter(u => u.gender === 'male' && u.canReproduce(config.reproCost));
        const females = units.filter(u => u.gender === 'female' && u.canReproduce(config.reproCost));
        
        // Пошук пар для розмноження
        for (let female of females) {
            if (newUnits.length >= 3) break;
            if (!female.canReproduce(config.reproCost)) continue;
            
            // Знайти найближчого сумісного чоловіка в радіусі сприйняття
            let bestMale = null;
            let bestScore = -1;
            
            for (let male of males) {
                if (!male.canReproduce(config.reproCost * 0.5)) continue;
                
                // Перевірка генетичної сумісності
                if (!female.isGeneticallyCompatible(male)) continue;
                
                // Перевірка фаз життя партнера
                if (!female.canReproduce(config.reproCost, male)) continue;
                
                const dx = male.x - female.x;
                const dy = male.y - female.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist > female.genome.sensing) continue;
                
                // Оцінка партнера: близькість + генетична схожість
                const similarity = female.getGeneticSimilarity(male);
                const distanceScore = 1 - (dist / female.genome.sensing);
                const score = similarity * 0.6 + distanceScore * 0.4;
                
                if (score > bestScore) {
                    bestScore = score;
                    bestMale = male;
                }
            }
            
            // Якщо знайдено сумісного партнера - розмноження
            if (bestMale && Math.random() < 0.15) {
                const result = female.reproduce(config.mutationStrength, config.reproCost, time, bestMale);
                const child = result.child;
                newUnits.push(child);
                
                // Логування народження
                const childGender = child.gender === 'male' ? '♂' : '♀';
                const momGen = female.generation;
                const dadGen = bestMale.generation;
                
                // Перевіряємо чи дитина має віруси
                const virusCount = child.viruses.length;
                let birthMsg = `🍼 ${child.name.firstName} ${childGender} Gen${child.generation}`;
                if (virusCount > 0) {
                    birthMsg += ` [🦠 ${virusCount}]`;
                }
                addLogEntry('birth', birthMsg);
                
                // Логування подій з вірусами
                for (const event of result.virusEvents) {
                    if (event.type === 'virus_new') {
                        addLogEntry('virus', event.message);
                    } else if (event.type === 'virus_inherited') {
                        // Не логуємо успадкування щоб не засмічувати
                        // addLogEntry('virus', event.message);
                    } else if (event.type === 'virus_mutation') {
                        addLogEntry('virus_mutation', event.message);
                    } else if (event.type === 'gene_degradation') {
                        addLogEntry('mutation', event.message);
                    }
                }
            }
        }
        
        units.push(...newUnits);
    }
    
    /**
     * Природний відбір - видалення найслабших при перенаселенні
     */
    function naturalSelection() {
        if (units.length > config.maxPopulation) {
            // Сортування за fitness
            units.sort((a, b) => b.getFitness() - a.getFitness());
            
            // Видалення найслабших
            const excess = units.length - config.maxPopulation;
            for (let i = 0; i < excess; i++) {
                const weakest = units.pop();
                if (weakest) weakest.alive = false;
            }
        }
    }
    
    /**
     * Відображення рельєфу як фону
     */
    function drawTerrain() {
        // Використовуємо кеш для продуктивності
        if (!terrainCache || terrainCache.width !== p.width || terrainCache.height !== p.height) {
            generateTerrainCache();
        }
        
        if (terrainCache) {
            p.image(terrainCache, 0, 0);
        }
    }
    
    /**
     * Генерація кешу рельєфу
     */
    function generateTerrainCache() {
        const resolution = 8; // Роздільна здатність
        terrainCache = p.createGraphics(p.width, p.height);
        terrainCache.colorMode(p.HSB, 360, 100, 100, 100);
        terrainCache.noStroke();
        
        for (let x = 0; x < p.width; x += resolution) {
            for (let y = 0; y < p.height; y += resolution) {
                // Багатошаровий шум для рельєфу
                const nx = x * 0.005;
                const ny = y * 0.005;
                
                // Базовий шум для висоти
                let elevation = p.noise(nx, ny);
                elevation += p.noise(nx * 2, ny * 2) * 0.5;
                elevation += p.noise(nx * 4, ny * 4) * 0.25;
                elevation /= 1.75;
                
                // Шум для вологості
                let moisture = p.noise(nx + 100, ny + 100);
                
                // Визначаємо біом
                let hue, sat, bri;
                
                if (elevation < 0.3) {
                    // Вода (темно-синя)
                    hue = 210;
                    sat = 60;
                    bri = 25 + elevation * 20;
                } else if (elevation < 0.4) {
                    // Пісок/пляж
                    hue = 45;
                    sat = 30;
                    bri = 35;
                } else if (elevation < 0.6) {
                    // Трава/ліс
                    if (moisture > 0.5) {
                        // Ліс (темно-зелений)
                        hue = 130;
                        sat = 50;
                        bri = 20 + moisture * 10;
                    } else {
                        // Трава (світло-зелена)
                        hue = 100;
                        sat = 40;
                        bri = 25 + moisture * 10;
                    }
                } else if (elevation < 0.75) {
                    // Пагорби
                    hue = 90;
                    sat = 30;
                    bri = 20;
                } else {
                    // Гори
                    hue = 30;
                    sat = 15;
                    bri = 15 + (elevation - 0.75) * 20;
                }
                
                terrainCache.fill(hue, sat, bri, 60);
                terrainCache.rect(x, y, resolution, resolution);
            }
        }
    }
    
    /**
     * Отримати дані рельєфу для позиції
     * @returns {object} { elevation, moisture, biome, speedModifier, passable }
     */
    function getTerrainAt(x, y) {
        const nx = x * 0.005;
        const ny = y * 0.005;
        
        // Базовий шум для висоти
        let elevation = p.noise(nx, ny);
        elevation += p.noise(nx * 2, ny * 2) * 0.5;
        elevation += p.noise(nx * 4, ny * 4) * 0.25;
        elevation /= 1.75;
        
        // Шум для вологості
        let moisture = p.noise(nx + 100, ny + 100);
        
        // Визначаємо біом та прохідність
        let biome, speedModifier, passable;
        
        if (elevation < 0.3) {
            biome = 'water';
            speedModifier = 0;
            passable = false;
        } else if (elevation < 0.4) {
            biome = 'sand';
            speedModifier = 0.7;
            passable = true;
        } else if (elevation < 0.6) {
            biome = moisture > 0.5 ? 'forest' : 'grass';
            speedModifier = moisture > 0.5 ? 0.8 : 1.0;
            passable = true;
        } else if (elevation < 0.75) {
            biome = 'hills';
            speedModifier = 0.6;
            passable = true;
        } else {
            biome = 'mountain';
            speedModifier = 0;
            passable = false;
        }
        
        return { elevation, moisture, biome, speedModifier, passable };
    }
    
    // Робимо функцію доступною глобально
    window.getTerrainAt = (x, y) => getTerrainAt(x, y);
    
    /**
     * Знайти прохідну позицію поруч
     */
    function findPassablePosition(x, y, maxAttempts = 50) {
        const padding = config.boundaryPadding;
        
        for (let i = 0; i < maxAttempts; i++) {
            const testX = p.random(padding, p.width - padding);
            const testY = p.random(padding, p.height - padding);
            const terrain = getTerrainAt(testX, testY);
            
            if (terrain.passable) {
                return { x: testX, y: testY };
            }
        }
        
        // Якщо не знайшли - повертаємо оригінальну позицію
        return { x, y };
    }
    
    /**
     * Відображення шумового поля як фону (старе)
     */
    function drawNoiseField() {
        const resolution = 20; // Роздільна здатність сітки
        const time = p.frameCount;
        
        p.noStroke();
        
        for (let x = 0; x < p.width; x += resolution) {
            for (let y = 0; y < p.height; y += resolution) {
                const energyValue = noiseManager.getEnergyField(x, y, time);
                
                // Колір на основі значення енергії
                const hue = energyValue * 120; // Від червоного до зеленого
                p.fill(hue, 50, 30, 50);
                p.rect(x, y, resolution, resolution);
            }
        }
    }
    
    /**
     * Оновлення статистики в UI
     */
    function updateStats() {
        document.getElementById('unitCount').textContent = units.length;
        document.getElementById('frameCount').textContent = totalFrames;
        
        // Підрахунок статей
        const males = units.filter(u => u.gender === 'male').length;
        const females = units.filter(u => u.gender === 'female').length;
        document.getElementById('maleCount').textContent = males;
        document.getElementById('femaleCount').textContent = females;
        
        // Підрахунок інфікованих
        const infected = units.filter(u => u.viruses.length > 0).length;
        const infectedEl = document.getElementById('infectedCount');
        if (infectedEl) {
            infectedEl.textContent = infected;
        }
        
        // Рослини та тварини
        const plantCountEl = document.getElementById('plantCount');
        if (plantCountEl) {
            const nonTrees = plants.filter(p => p.type !== PlantType.TREE).length;
            plantCountEl.textContent = nonTrees;
        }
        
        // Дерева
        const treeCountEl = document.getElementById('treeCount');
        if (treeCountEl) {
            const treeCount = plants.filter(p => p.type === PlantType.TREE).length;
            treeCountEl.textContent = treeCount;
        }
        
        const animalCountEl = document.getElementById('animalCount');
        if (animalCountEl) {
            const predators = animals.filter(a => a.type === 'predator').length;
            const herbivores = animals.filter(a => a.type === 'herbivore').length;
            animalCountEl.textContent = `${herbivores}🌿 / ${predators}🔴`;
        }
        
        // Середня енергія та час життя
        if (units.length > 0) {
            const avgEnergy = units.reduce((sum, u) => sum + u.energy, 0) / units.length;
            document.getElementById('avgEnergy').textContent = avgEnergy.toFixed(1);
            
            // Середній залишок часу життя у відсотках
            const avgLifespan = units.reduce((sum, u) => sum + u.getLifespanRatio(), 0) / units.length * 100;
            
            // Оновлення прогрес-бару життя
            const lifespanBar = document.getElementById('lifespanBar');
            if (lifespanBar) {
                lifespanBar.style.width = `${avgLifespan}%`;
            }
            
            // Максимальне покоління
            const maxGen = Math.max(...units.map(u => u.generation));
            document.getElementById('maxGeneration').textContent = maxGen;
            
            // Середній голод
            const avgHungerEl = document.getElementById('avgHunger');
            if (avgHungerEl) {
                const avgHunger = units.reduce((sum, u) => sum + u.hunger, 0) / units.length;
                avgHungerEl.textContent = avgHunger.toFixed(0);
            }
            
            // Середній інтелект
            const avgIntelligenceEl = document.getElementById('avgIntelligence');
            if (avgIntelligenceEl) {
                const avgIntelligence = units.reduce((sum, u) => sum + (u.intelligence || 0), 0) / units.length * 100;
                avgIntelligenceEl.textContent = avgIntelligence.toFixed(0);
            }
            
            // Юніти зі зброєю
            const armedCountEl = document.getElementById('armedCount');
            if (armedCountEl) {
                const armedCount = units.filter(u => u.weapon).length;
                armedCountEl.textContent = armedCount;
            }
            
            // Оновлення гендерного бару
            const genderBarMale = document.getElementById('genderBarMale');
            const genderBarFemale = document.getElementById('genderBarFemale');
            if (genderBarMale && genderBarFemale) {
                const malePercent = (males / units.length) * 100;
                genderBarMale.style.width = `${malePercent}%`;
                genderBarFemale.style.width = `${100 - malePercent}%`;
            }
        } else {
            document.getElementById('avgEnergy').textContent = '0';
            const lifespanBar = document.getElementById('lifespanBar');
            if (lifespanBar) lifespanBar.style.width = '0%';
            document.getElementById('maxGeneration').textContent = '0';
        }
    }
};

// Запуск p5.js в instance mode
new p5(sketch);
