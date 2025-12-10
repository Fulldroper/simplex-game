/**
 * Unit.js
 * Клас юніта (агента) для симуляції мутацій
 * Містить геном, енергію, логіку руху та розмноження
 */

// Фази життя юніта
export const LifePhase = {
    CHILD: 'child',      // Дитина - не може розмножуватись
    YOUNG: 'young',      // Молодий - може розмножуватись
    ADULT: 'adult',      // Дорослий - найкращий час для розмноження
    ELDER: 'elder'       // Старий - не може розмножуватись
};

// Типи вірусів
export const VirusType = {
    NONE: null,
    SIZE_DECAY: 'size_decay',           // Деградація розміру
    SPEED_DECAY: 'speed_decay',         // Деградація швидкості
    STRENGTH_DECAY: 'strength_decay',   // Деградація сили
    ENDURANCE_DECAY: 'endurance_decay', // Деградація витривалості
    LIFESPAN_DECAY: 'lifespan_decay',   // Скорочення життя
    ENERGY_DRAIN: 'energy_drain'        // Витік енергії
};

// Інформація про віруси
export const VirusInfo = {
    [VirusType.SIZE_DECAY]: { name: 'Карликовість', emoji: '🦠', gene: 'size', effect: -0.02 },
    [VirusType.SPEED_DECAY]: { name: 'Сповільнення', emoji: '🐌', gene: 'speed', effect: -0.01 },
    [VirusType.STRENGTH_DECAY]: { name: 'Слабкість', emoji: '💔', gene: 'strength', effect: -0.005 },
    [VirusType.ENDURANCE_DECAY]: { name: 'Крихкість', emoji: '🩹', gene: 'endurance', effect: -0.005 },
    [VirusType.LIFESPAN_DECAY]: { name: 'Старіння', emoji: '⏳', gene: 'lifespan', effect: -2 },
    [VirusType.ENERGY_DRAIN]: { name: 'Виснаження', emoji: '🔋', gene: 'energy', effect: -0.1 }
};

// Українські імена для генерації ПІБ
const MALE_NAMES = [
    'Олександр', 'Максим', 'Артем', 'Дмитро', 'Андрій', 'Богдан', 'Владислав', 'Євген',
    'Іван', 'Кирило', 'Микола', 'Олег', 'Павло', 'Роман', 'Сергій', 'Тарас', 'Юрій', 'Ярослав',
    'Віктор', 'Григорій', 'Денис', 'Ігор', 'Леонід', 'Михайло', 'Назар', 'Остап', 'Петро', 'Святослав'
];

const FEMALE_NAMES = [
    'Анастасія', 'Вікторія', 'Дарина', 'Єлизавета', 'Ірина', 'Катерина', 'Марія', 'Наталія',
    'Оксана', 'Олена', 'Софія', 'Тетяна', 'Юлія', 'Яна', 'Аліна', 'Богдана', 'Валерія', 'Галина',
    'Діана', 'Злата', 'Карина', 'Лілія', 'Мирослава', 'Надія', 'Ольга', 'Поліна', 'Світлана', 'Христина'
];

const SURNAMES = [
    'Коваленко', 'Бондаренко', 'Шевченко', 'Мельник', 'Бойко', 'Ткаченко', 'Кравченко', 'Олійник',
    'Поліщук', 'Савченко', 'Руденко', 'Мороз', 'Литвиненко', 'Павленко', 'Гончаренко', 'Левченко',
    'Петренко', 'Сидоренко', 'Федоренко', 'Харченко', 'Яковенко', 'Дмитренко', 'Іваненко', 'Марченко',
    'Романенко', 'Тимошенко', 'Василенко', 'Захарченко', 'Кузьменко', 'Лисенко'
];

// Глобальний лічильник для унікальних ID
let unitIdCounter = 0;

/**
 * Генерація ПІБ для юніта
 * @param {string} gender - стать
 * @param {string} fatherName - ім'я батька (для по батькові)
 * @param {string} parentSurname - прізвище батьків
 * @returns {object} об'єкт з ім'ям, прізвищем та по батькові
 */
function generateName(gender, fatherName = null, parentSurname = null) {
    const names = gender === 'male' ? MALE_NAMES : FEMALE_NAMES;
    const firstName = names[Math.floor(Math.random() * names.length)];
    
    // Прізвище: успадковується або випадкове
    let surname = parentSurname || SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
    
    // По батькові: якщо є ім'я батька
    let patronymic = '';
    if (fatherName) {
        // Створюємо по батькові з імені батька
        const suffix = gender === 'male' ? 'ович' : 'івна';
        // Спрощена логіка для по батькові
        if (fatherName.endsWith('й') || fatherName.endsWith('ій')) {
            patronymic = fatherName.slice(0, -1) + suffix;
        } else if (fatherName.endsWith('о')) {
            patronymic = fatherName.slice(0, -1) + suffix;
        } else {
            patronymic = fatherName + suffix;
        }
    }
    
    return {
        firstName,
        surname,
        patronymic,
        fullName: patronymic ? `${surname} ${firstName} ${patronymic}` : `${surname} ${firstName}`
    };
}

export class Unit {
    /**
     * Конструктор юніта
     * @param {number} x - початкова позиція X
     * @param {number} y - початкова позиція Y
     * @param {object} genome - геном юніта (опціонально)
     * @param {object} noiseManager - менеджер шуму
     * @param {object} p - p5.js instance
     * @param {string} gender - стать юніта (опціонально)
     * @param {object} virusData - дані про віруси (опціонально)
     * @param {object} parentInfo - інформація про батьків для ПІБ
     */
    constructor(x, y, genome, noiseManager, p, gender = null, virusData = null, parentInfo = null) {
        this.p = p;
        this.noiseManager = noiseManager;
        
        // Унікальний ID
        this.id = ++unitIdCounter;
        
        // Позиція та рух
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = Math.random() * Math.PI * 2;
        
        // Соціальні сили (для групування та агресії)
        this.socialForceX = 0;
        this.socialForceY = 0;
        
        // Унікальний seed для шуму цього юніта
        this.seedX = Math.random() * 10000;
        this.seedY = Math.random() * 10000;
        this.seedT = Math.random() * 10000;
        
        // Геном (з мутаціями якщо передано)
        this.genome = genome || this.createRandomGenome();
        
        // Стать: 'male' або 'female'
        this.gender = gender || (Math.random() < 0.5 ? 'male' : 'female');
        
        // ПІБ (Прізвище Ім'я По батькові)
        if (parentInfo) {
            this.name = generateName(
                this.gender,
                parentInfo.fatherFirstName,
                parentInfo.surname
            );
        } else {
            this.name = generateName(this.gender);
        }
        
        // Родинні зв'язки
        this.motherId = parentInfo?.motherId || null;
        this.fatherId = parentInfo?.fatherId || null;
        this.childrenIds = [];
        
        // Система вірусів
        this.viruses = []; // Масив вірусів
        if (virusData && virusData.length > 0) {
            this.viruses = virusData.map(v => ({...v}));
        }
        
        // Енергія
        this.energy = 100;
        this.maxEnergy = 150;
        
        // Голод (0 = ситий, 100 = голодний)
        this.hunger = 20 + Math.random() * 20;
        this.maxHunger = 100;
        this.hungerRate = 0.03; // Швидкість голодання
        
        // Час життя (в кадрах) - базовий 3000-5000 кадрів (~50-80 секунд при 60fps)
        this.maxLifespan = Math.floor(3000 + Math.random() * 2000);
        this.lifespan = this.maxLifespan;
        
        // Фази життя (у відсотках від maxLifespan)
        this.childPhaseEnd = 0.1;    // 10% - дитина
        this.youngPhaseEnd = 0.3;    // 30% - молодий
        this.adultPhaseEnd = 0.75;   // 75% - дорослий
        // після 75% - старий
        
        // Вік та покоління
        this.age = 0;
        this.generation = genome ? (genome.generation || 0) + 1 : 0;
        
        // ===== НОВІ ПАРАМЕТРИ =====
        
        // Інтелект (зростає з поколіннями та сприйняттям батьків)
        this.intelligence = this.calculateInitialIntelligence(genome, parentInfo);
        
        // Моногамія (особистий вибір при народженні)
        this.isMonogamous = Math.random() < 0.6; // 60% моногамні
        this.partnerId = null; // ID постійного партнера (для моногамних)
        
        // Соціальна поведінка
        this.helpfulness = Math.random(); // Схильність допомагати (0-1)
        this.randomKillChance = this.genome.aggression > 0.8 ? 0.001 : 0; // Випадкові вбивства для агресивних
        
        // AI стан
        this.currentAction = 'wander'; // wander, seek_food, seek_partner, flee, attack, help, farm, craft, cooperate
        this.actionTarget = null;
        this.actionCooldown = 0;
        this.farmPlot = null; // Координати ферми (для розумних)
        
        // Система зброї
        this.weapon = null; // { type: 'spear'|'club'|'bow', damage: number, durability: number }
        this.resources = 0; // Ресурси для крафту (від рослин)
        
        // Кооперація
        this.cooperationPartners = []; // ID юнітів з якими кооперується
        this.cooperationTarget = null; // Спільна ціль
        
        // Фермерство тварин
        this.tamedAnimals = []; // ID приручених тварин
        
        // Позиція смерті (для відображення)
        this.deathPosition = null;
        
        // Статус
        this.alive = true;
        
        // Візуальні ефекти
        this.eyeOffset = Math.random() * 0.3 + 0.2;
        this.blinkTimer = Math.random() * 100;
        
        // Поточна ціль для атаки (агресія)
        this.attackTarget = null;
        this.attackCooldown = 0;
        
        // Ціль для їжі (рослина або тварина)
        this.foodTarget = null;
        
        // Для логування подій з вірусами
        this.virusEvents = [];
    }
    
    /**
     * Розрахунок початкового інтелекту
     */
    calculateInitialIntelligence(genome, parentInfo) {
        let baseIntelligence = 0.1; // Базовий інтелект
        
        // Бонус від покоління
        const genBonus = (genome?.generation || 0) * 0.02;
        
        // Бонус від сприйняття
        const sensingBonus = (genome?.sensing || 30) / 100;
        
        // Спадковість від батьків (якщо є)
        // Це буде встановлено при народженні від батьків
        
        return Math.min(1.0, baseIntelligence + genBonus + sensingBonus * 0.3);
    }
    
    /**
     * Перевірити чи юніт є носієм вірусу
     * @param {string} virusType - тип вірусу
     * @returns {boolean}
     */
    hasVirus(virusType) {
        return this.viruses.some(v => v.type === virusType);
    }
    /**
     * Перевірити чи вірус активний для цього юніта (залежить від статі)
     * @param {object} virus - об'єкт вірусу
     * @returns {boolean}
     */
    isVirusActive(virus) {
        if (!virus.targetGender) return true; // Вірус діє на всіх
        return virus.targetGender === this.gender;
    }
    
    /**
     * Додати вірус юніту
     * @param {string} virusType - тип вірусу
     * @param {string} targetGender - стать на яку діє вірус ('male', 'female' або null для всіх)
     * @returns {object} доданий вірус або null
     */
    addVirus(virusType, targetGender = null) {
        if (this.hasVirus(virusType)) return null;
        
        const virus = {
            type: virusType,
            targetGender: targetGender, // null = діє на всіх, 'male' або 'female' = тільки на цю стать
            inherited: false // чи був успадкований
        };
        
        this.viruses.push(virus);
        return virus;
    }
    
    /**
     * Застосувати ефекти вірусів
     */
    applyVirusEffects() {
        for (const virus of this.viruses) {
            // Перевіряємо чи вірус активний для цієї статі
            if (!this.isVirusActive(virus)) continue;
            
            const info = VirusInfo[virus.type];
            if (!info) continue;
            
            // Сила вірусу впливає на ефект (за замовчуванням 1.0)
            const strength = virus.strength || 1.0;
            const effect = info.effect * strength;
            
            // Застосовуємо ефект
            switch (info.gene) {
                case 'size':
                    this.genome.size = Math.max(2, this.genome.size + effect);
                    break;
                case 'speed':
                    this.genome.speed = Math.max(0.1, this.genome.speed + effect);
                    break;
                case 'strength':
                    this.genome.strength = Math.max(0.05, this.genome.strength + effect);
                    break;
                case 'endurance':
                    this.genome.endurance = Math.max(0.05, this.genome.endurance + effect);
                    break;
                case 'lifespan':
                    this.lifespan = Math.max(0, this.lifespan + effect);
                    break;
                case 'energy':
                    this.energy = Math.max(0, this.energy + effect);
                    break;
            }
        }
    }
    
    /**
     * Отримати список активних вірусів (що діють на цю стать)
     * @returns {Array} активні віруси
     */
    getActiveViruses() {
        return this.viruses.filter(v => this.isVirusActive(v));
    }
    
    /**
     * Отримати список вірусів-носіїв (не діють, але передаються)
     * @returns {Array} віруси-носії
     */
    getCarrierViruses() {
        return this.viruses.filter(v => !this.isVirusActive(v));
    }
    
    /**
     * З'їсти рослину
     * @param {Plant} plant - рослина
     * @returns {object} результат (poison, viruses, energy)
     */
    eatPlant(plant) {
        if (!plant.alive || !plant.mature) return null;
        
        const result = plant.consume();
        
        // Перевірка на отруту
        if (plant.isPoisonousFor('units')) {
            this.energy -= 30;
            this.hunger += 15; // Нудить
            return { poisoned: true, damage: 30 };
        }
        
        // Зменшуємо голод та отримуємо енергію
        this.hunger = Math.max(0, this.hunger - result.energy * 0.7);
        this.energy = Math.min(this.maxEnergy, this.energy + result.energy * 0.3);
        
        // Збираємо ресурси (якщо розумний)
        if (this.intelligence > 0.3) {
            const resourceGain = Math.floor(result.energy * 0.2 * this.intelligence);
            this.resources += resourceGain;
        }
        
        // Передача вірусів від рослини
        for (const virus of result.viruses) {
            if (virus.targetType === 'units' || virus.targetType === 'all') {
                this.addVirus(virus.type, virus.targetGender);
            }
        }
        
        return { poisoned: false, energy: result.energy };
    }
    
    /**
     * Вбити та з'їсти тварину
     * @param {Animal} animal - тварина
     * @returns {object} результат
     */
    eatAnimal(animal) {
        if (!animal.alive) return null;
        
        // Потрібно спочатку вбити
        const damage = this.getAttackDamage();
        animal.takeDamage(damage, this);
        
        if (!animal.alive) {
            // Тварина вбита - їмо
            const meatEnergy = animal.maxHealth * 0.6;
            this.hunger = Math.max(0, this.hunger - meatEnergy);
            this.energy = Math.min(this.maxEnergy, this.energy + meatEnergy * 0.3);
            
            // Передача вірусів від тварини
            for (const virus of animal.viruses) {
                if (virus.targetType === 'units' || virus.targetType === 'all') {
                    if (Math.random() < 0.5) {
                        this.addVirus(virus.type, virus.targetGender);
                    }
                }
            }
            
            return { killed: true, energy: meatEnergy };
        }
        
        return { killed: false, damage: damage };
    }
    
    /**
     * Пошук їжі поруч
     * @param {Array} plants - рослини
     * @param {Array} animals - тварини
     * @returns {object|null} найближча їжа
     */
    findFood(plants, animals) {
        let nearestFood = null;
        let minDist = this.genome.sensing * 1.5;
        
        // Шукаємо рослини (пріоритет для неагресивних)
        if (this.genome.aggression < 0.6) {
            for (const plant of plants) {
                if (!plant.alive || !plant.mature) continue;
                const dist = this.distanceTo(plant);
                if (dist < minDist) {
                    minDist = dist;
                    nearestFood = { type: 'plant', target: plant };
                }
            }
        }
        
        // Агресивні шукають тварин
        if (this.genome.aggression > 0.4) {
            for (const animal of animals) {
                if (!animal.alive) continue;
                // Не атакуємо занадто великих
                if (animal.size > this.genome.size * 1.5) continue;
                const dist = this.distanceTo(animal);
                if (dist < minDist * 0.8) { // Тварини мають вищий пріоритет для агресивних
                    minDist = dist;
                    nearestFood = { type: 'animal', target: animal };
                }
            }
        }
        
        return nearestFood;
    }
    
    /**
     * Знайти їжу та з'їсти якщо поруч
     */
    findAndEat(plants, animals) {
        const food = this.findFood(plants, animals);
        
        if (!food) {
            this.foodTarget = null;
            return null;
        }
        
        this.foodTarget = food.target;
        const dist = this.distanceTo(food.target);
        const eatRange = this.genome.size + (food.target.size || 10);
        
        if (dist < eatRange) {
            if (food.type === 'plant') {
                return this.eatPlant(food.target);
            } else if (food.type === 'animal' && this.attackCooldown === 0) {
                this.attackCooldown = 30;
                return this.eatAnimal(food.target);
            }
        }
        
        return null;
    }
    
    // ===== AI МЕТОДИ =====
    
    /**
     * Прийняття рішення про дію
     */
    decideAction(allUnits, plants, animals) {
        const phase = this.getLifePhase();
        const perception = this.genome.sensing / 60; // Нормалізоване сприйняття (0-1)
        const smartChoice = Math.random() < perception + this.intelligence; // Чим розумніший - тим кращі рішення
        
        // 1. Пріоритет: Втеча від небезпеки (якщо достатньо розумний щоб помітити)
        if (smartChoice) {
            const danger = this.detectDanger(allUnits, animals);
            if (danger) {
                this.currentAction = 'flee';
                this.actionTarget = danger;
                return;
            }
        }
        
        // 2. Пріоритет: Голод
        if (this.hunger > 50) {
            this.currentAction = 'seek_food';
            // Розумні уникають отруйних рослин
            this.actionTarget = smartChoice ? 'smart_food' : 'any_food';
            return;
        }
        
        // 3. Пріоритет: Пошук партнера (якщо дорослий)
        if (phase === LifePhase.ADULT || phase === LifePhase.YOUNG) {
            if (this.energy > 80 && this.hunger < 40) {
                // Моногамні шукають постійного партнера
                if (this.isMonogamous && !this.partnerId) {
                    this.currentAction = 'seek_partner';
                    this.actionTarget = 'permanent';
                    return;
                } else if (!this.isMonogamous) {
                    this.currentAction = 'seek_partner';
                    this.actionTarget = 'temporary';
                    return;
                }
            }
        }
        
        // 4. Допомога іншим (якщо добрий і розумний, є ресурси)
        if (this.helpfulness > 0.7 && this.intelligence > 0.4 && this.genome.aggression < 0.3 && this.resources >= 1) {
            const needyUnit = this.findNeedyUnit(allUnits);
            if (needyUnit && this.energy > 70) {
                this.currentAction = 'help';
                this.actionTarget = needyUnit;
                return;
            }
        }
        
        // 5. Фермерство (якщо дуже розумний)
        if (this.intelligence > 0.6 && this.genome.sensing > 45) {
            if (Math.random() < 0.1) { // 10% шанс зайнятись фермерством
                this.currentAction = 'farm';
                return;
            }
        }
        
        // 6. Агресія (для агресивних)
        if (this.genome.aggression > 0.6 && Math.random() < this.genome.aggression * 0.3) {
            const target = this.findAttackTarget(allUnits);
            if (target) {
                this.currentAction = 'attack';
                this.actionTarget = target;
                return;
            }
        }
        
        // 7. Збір ресурсів (якщо розумний і потрібні ресурси для зброї)
        if (this.intelligence > 0.4 && !this.weapon && this.resources < 5 && this.hunger < 60) {
            this.currentAction = 'gather';
            return;
        }
        
        // 8. Крафт зброї (якщо є ресурси і немає зброї)
        if (this.intelligence > 0.5 && !this.weapon && this.resources >= 3) {
            this.currentAction = 'craft';
            return;
        }
        
        // 9. Кооперація для полювання
        if (this.intelligence > 0.4 && this.hunger > 30) {
            const nearbyAllies = allUnits.filter(u => 
                u.id !== this.id && 
                u.alive && 
                this.distanceTo(u) < this.genome.sensing &&
                this.getGeneticSimilarity(u) > 0.4
            );
            
            if (nearbyAllies.length >= 2) {
                // Шукаємо велику здобич
                const bigPrey = animals.find(a => 
                    a.alive && 
                    a.type === 'herbivore' && 
                    a.size > this.genome.size * 0.8 &&
                    this.distanceTo(a) < this.genome.sensing * 1.5
                );
                
                if (bigPrey) {
                    this.currentAction = 'cooperate';
                    this.actionTarget = bigPrey;
                    this.startCooperation(nearbyAllies.slice(0, 3), bigPrey);
                    return;
                }
            }
        }
        
        // За замовчуванням - блукання
        this.currentAction = 'wander';
        this.actionTarget = null;
    }
    
    /**
     * Виконання поточної дії
     */
    executeAction(allUnits, plants, animals) {
        switch (this.currentAction) {
            case 'flee':
                this.fleeFrom(this.actionTarget);
                break;
            case 'seek_food':
                this.seekFood(plants, animals);
                break;
            case 'seek_partner':
                this.seekPartner(allUnits);
                break;
            case 'help':
                this.helpUnit(this.actionTarget);
                break;
            case 'farm':
                this.doFarming(plants);
                break;
            case 'attack':
                this.attackUnit(this.actionTarget);
                break;
            case 'craft':
                this.craftWeapon();
                this.actionCooldown = 60; // Крафт займає час
                break;
            case 'gather':
                this.gatherResourcesAction(plants);
                break;
            case 'cooperate':
                this.cooperativeAttack(this.cooperationTarget, allUnits);
                break;
            default:
                // wander - нічого не робимо, рух за шумом
                break;
        }
    }
    
    /**
     * Виявлення небезпеки
     */
    detectDanger(allUnits, animals) {
        const dangerRadius = this.genome.sensing * 1.5;
        
        // Шукаємо агресивних юнітів поруч
        for (const unit of allUnits) {
            if (unit.id === this.id || !unit.alive) continue;
            // Озброєні більш небезпечні
            const threatLevel = unit.genome.aggression * unit.genome.strength * (unit.weapon ? 1.5 : 1);
            const myStrength = this.genome.strength * (this.weapon ? 1.5 : 1);
            
            if (threatLevel > myStrength * 0.8) {
                const dist = this.distanceTo(unit);
                if (dist < dangerRadius) {
                    return unit;
                }
            }
        }
        
        // Шукаємо хижаків
        for (const animal of animals) {
            if (!animal.alive || animal.type !== 'predator') continue;
            const dist = this.distanceTo(animal);
            if (dist < dangerRadius && animal.size > this.genome.size) {
                return animal;
            }
        }
        
        return null;
    }
    
    /**
     * Втеча від небезпеки
     */
    fleeFrom(danger) {
        if (!danger) return;
        
        const dx = this.x - danger.x;
        const dy = this.y - danger.y;
        this.socialForceX = dx * 0.5;
        this.socialForceY = dy * 0.5;
    }
    
    /**
     * Пошук їжі з урахуванням інтелекту
     */
    seekFood(plants, animals) {
        // Радіус пошуку залежить від інтелекту
        const searchRadius = this.genome.sensing * (1 + this.intelligence * 0.5);
        
        // Розумні краще знаходять їжу
        const food = this.findBestFood(plants, animals, searchRadius);
        if (food) {
            this.foodTarget = food;
            
            // Рухаємось до їжі
            const dx = food.x - this.x;
            const dy = food.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Якщо близько - не крутимось
            if (dist > this.genome.size * 2) {
                this.socialForceX = dx / dist * 0.5;
                this.socialForceY = dy / dist * 0.5;
            }
        }
    }
    
    /**
     * Покращений пошук їжі з урахуванням інтелекту
     */
    findBestFood(plants, animals, searchRadius) {
        let best = null;
        let bestScore = -1;
        
        // Пошук рослин
        for (const plant of plants) {
            if (!plant.alive || !plant.mature) continue;
            
            const dist = this.distanceTo(plant);
            if (dist > searchRadius) continue;
            
            // Базовий бал = енергія / відстань
            let score = plant.energy / (dist + 10);
            
            // Розумні уникають отруйних рослин
            if (plant.isPoisonousFor && plant.isPoisonousFor('units')) {
                if (this.intelligence > 0.3) {
                    score *= 0.1; // Майже повністю уникаємо
                } else if (this.intelligence > 0.1) {
                    score *= 0.5; // Частково уникаємо
                }
                // Нерозумні не розуміють небезпеки
            }
            
            // Розумні віддають перевагу більш поживній їжі
            if (this.intelligence > 0.5) {
                score *= (1 + plant.energy / 50);
            }
            
            // Враховуємо прохідність шляху
            if (typeof window !== 'undefined' && window.getTerrainAt) {
                // Перевіряємо чи шлях прохідний (проста перевірка середньої точки)
                const midX = (this.x + plant.x) / 2;
                const midY = (this.y + plant.y) / 2;
                const midTerrain = window.getTerrainAt(midX, midY);
                if (!midTerrain.passable) {
                    score *= 0.3; // Штраф за непрохідний шлях
                }
            }
            
            if (score > bestScore) {
                bestScore = score;
                best = plant;
            }
        }
        
        // Пошук тварин (для хижих юнітів)
        if (this.genome.aggression > 0.5) {
            for (const animal of animals) {
                if (!animal.alive) continue;
                if (animal.type === 'predator' && animal.health > this.energy) continue; // Не атакуємо сильніших хижаків
                
                const dist = this.distanceTo(animal);
                if (dist > searchRadius) continue;
                
                // Рослиноїдні більш поживні
                let score = (animal.health || 50) / (dist + 10);
                if (animal.type === 'herbivore') {
                    score *= 1.5;
                }
                
                // Розумні оцінюють ризик
                if (this.intelligence > 0.4) {
                    const riskFactor = animal.damage ? animal.damage / 20 : 0.5;
                    score /= (1 + riskFactor);
                }
                
                if (score > bestScore) {
                    bestScore = score;
                    best = animal;
                }
            }
        }
        
        return best;
    }
    
    /**
     * Пошук партнера
     */
    seekPartner(allUnits) {
        const validPartners = allUnits.filter(u => 
            u.id !== this.id && 
            u.alive && 
            u.gender !== this.gender &&
            u.canReproduce && u.canReproduce(30)
        );
        
        if (validPartners.length === 0) return;
        
        let best = null;
        let bestScore = -1;
        
        for (const partner of validPartners) {
            const dist = this.distanceTo(partner);
            if (dist > this.genome.sensing * 2) continue;
            
            // Оцінка партнера (розумні вибирають краще)
            let score = 1;
            
            if (this.intelligence > 0.3) {
                // Враховуємо генетичну сумісність
                const compatibility = this.getGeneticSimilarity(partner);
                score *= compatibility;
                
                // Враховуємо здоров'я партнера
                score *= partner.energy / partner.maxEnergy;
                
                // Моногамні шукають інших моногамних
                if (this.isMonogamous && partner.isMonogamous) {
                    score *= 1.5;
                }
            }
            
            score /= (dist + 1);
            
            if (score > bestScore) {
                bestScore = score;
                best = partner;
            }
        }
        
        if (best) {
            // Рухаємось до партнера
            const dx = best.x - this.x;
            const dy = best.y - this.y;
            this.socialForceX = dx * 0.3;
            this.socialForceY = dy * 0.3;
        }
    }
    
    /**
     * Знайти юніта якому потрібна допомога
     */
    findNeedyUnit(allUnits) {
        for (const unit of allUnits) {
            if (unit.id === this.id || !unit.alive) continue;
            
            // Шукаємо тих хто голодний або поранений
            if (unit.hunger > 70 || unit.energy < 30) {
                const dist = this.distanceTo(unit);
                if (dist < this.genome.sensing) {
                    return unit;
                }
            }
        }
        return null;
    }
    
    /**
     * Допомогти іншому юніту (потребує ресурси)
     */
    helpUnit(target) {
        if (!target || !target.alive) return;
        
        const dist = this.distanceTo(target);
        
        // Підходимо ближче
        if (dist > 20) {
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            this.socialForceX = dx * 0.2;
            this.socialForceY = dy * 0.2;
            return;
        }
        
        // Ділимося енергією (потрібні ресурси для "медикаментів")
        if (this.energy > 50 && target.energy < 50 && this.resources >= 1) {
            const share = Math.min(20, this.energy - 40);
            this.energy -= share;
            target.energy = Math.min(target.maxEnergy, target.energy + share);
            this.resources -= 1; // Витрачаємо ресурс на лікування
        }
        
        // Ділимося їжею (зменшуємо голод) - потрібні ресурси
        if (this.hunger < 30 && target.hunger > 50 && this.resources >= 1) {
            const share = Math.min(20, 50 - this.hunger);
            this.hunger += share * 0.5;
            target.hunger = Math.max(0, target.hunger - share);
            this.resources -= 1; // Витрачаємо ресурс на їжу
        }
        
        // Передаємо зброю якщо є зайва
        if (this.weapon && !target.weapon && this.resources > 5) {
            target.weapon = this.weapon;
            this.weapon = null;
        }
    }
    
    /**
     * Фермерство - посадка рослин та розведення тварин
     */
    doFarming(plants) {
        // Збираємо ресурси з рослин
        if (!this.farmPlot) {
            this.farmPlot = {
                x: this.x + (Math.random() - 0.5) * 100,
                y: this.y + (Math.random() - 0.5) * 100
            };
        }
        
        const dx = this.farmPlot.x - this.x;
        const dy = this.farmPlot.y - this.y;
        this.socialForceX = dx * 0.1;
        this.socialForceY = dy * 0.1;
    }
    
    // ===== СИСТЕМА ЗБРОЇ =====
    
    /**
     * Створити зброю (потребує ресурсів)
     */
    craftWeapon() {
        if (this.resources < 3 || this.intelligence < 0.4) return false;
        
        const weapons = [
            { type: 'club', damage: 15, durability: 10, cost: 3 },    // Дубинка
            { type: 'spear', damage: 25, durability: 8, cost: 5 },    // Спис
            { type: 'bow', damage: 20, durability: 6, cost: 7 }       // Лук
        ];
        
        // Вибираємо зброю залежно від інтелекту та ресурсів
        let weapon = weapons[0];
        if (this.intelligence > 0.6 && this.resources >= 5) weapon = weapons[1];
        if (this.intelligence > 0.8 && this.resources >= 7) weapon = weapons[2];
        
        if (this.resources >= weapon.cost) {
            this.resources -= weapon.cost;
            this.weapon = { ...weapon };
            return true;
        }
        return false;
    }
    
    /**
     * Збір ресурсів з рослин (потребує інтелект)
     */
    gatherResources(plant) {
        if (!plant || !plant.alive || !plant.mature) return 0;
        
        // Потрібен мінімальний інтелект для збору
        if (this.intelligence < 0.3) return 0;
        
        // Кількість залежить від інтелекту
        const baseGather = Math.min(plant.energy * 0.3, 5);
        const gathered = Math.floor(baseGather * (0.5 + this.intelligence * 0.5));
        this.resources += gathered;
        return gathered;
    }
    
    /**
     * AI дія - активний збір ресурсів
     */
    gatherResourcesAction(plants) {
        // Знаходимо найближчу зрілу рослину
        let nearestPlant = null;
        let nearestDist = Infinity;
        
        for (const plant of plants) {
            if (!plant.alive || !plant.mature) continue;
            // Уникаємо отруйних якщо розумні
            if (this.intelligence > 0.4 && plant.isPoisonousFor && plant.isPoisonousFor('units')) continue;
            
            const dist = this.distanceTo(plant);
            if (dist < this.genome.sensing * 1.5 && dist < nearestDist) {
                nearestDist = dist;
                nearestPlant = plant;
            }
        }
        
        if (nearestPlant) {
            // Рухаємось до рослини
            const dx = nearestPlant.x - this.x;
            const dy = nearestPlant.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            this.socialForceX = dx / dist * 0.6;
            this.socialForceY = dy / dist * 0.6;
            
            // Якщо близько - збираємо
            if (dist < this.genome.size + 10) {
                const gathered = this.gatherResources(nearestPlant);
                // Невелике споживання енергії від рослини (не вбиваємо)
                if (gathered > 0) {
                    nearestPlant.energy -= gathered * 0.5;
                    if (nearestPlant.energy <= 0) nearestPlant.alive = false;
                }
            }
        }
    }
    
    /**
     * Передати зброю іншому юніту
     */
    giveWeapon(target) {
        if (!this.weapon || !target || target.weapon) return false;
        
        target.weapon = this.weapon;
        this.weapon = null;
        return true;
    }
    
    // ===== КООПЕРАЦІЯ =====
    
    /**
     * Почати кооперацію для полювання
     */
    startCooperation(partners, target) {
        if (!target || partners.length === 0) return;
        
        this.cooperationPartners = partners.map(p => p.id);
        this.cooperationTarget = target;
        
        // Повідомляємо партнерів
        for (const partner of partners) {
            if (!partner.cooperationTarget) {
                partner.cooperationPartners = [this.id, ...partners.filter(p => p.id !== partner.id).map(p => p.id)];
                partner.cooperationTarget = target;
            }
        }
    }
    
    /**
     * Виконати кооперативну атаку
     */
    cooperativeAttack(target, allUnits) {
        if (!target || !target.alive) {
            this.cooperationTarget = null;
            this.cooperationPartners = [];
            return;
        }
        
        const dist = this.distanceTo(target);
        
        // Рухаємось до цілі
        if (dist > this.genome.size * 3) {
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            this.socialForceX = dx * 0.4;
            this.socialForceY = dy * 0.4;
            return;
        }
        
        // Атакуємо разом - бонус за кількість
        if (this.attackCooldown === 0) {
            const partnerCount = this.cooperationPartners.filter(id => {
                const partner = allUnits.find(u => u.id === id);
                return partner && partner.alive && partner.distanceTo(target) < partner.genome.size * 4;
            }).length;
            
            // Бонусний урон за кооперацію
            const coopBonus = 1 + partnerCount * 0.5;
            let damage = this.getAttackDamage() * coopBonus;
            
            // Бонус від зброї
            if (this.weapon) {
                damage += this.weapon.damage;
                this.weapon.durability--;
                if (this.weapon.durability <= 0) {
                    this.weapon = null;
                }
            }
            
            target.energy -= damage;
            this.attackCooldown = 20;
        }
    }
    
    /**
     * Атака на юніта
     */
    attackUnit(target) {
        if (!target || !target.alive) return;
        
        const dist = this.distanceTo(target);
        
        // Підходимо для атаки
        if (dist > this.genome.size * 2) {
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            this.socialForceX = dx * 0.3;
            this.socialForceY = dy * 0.3;
        }
        
        // Атакуємо якщо близько
        if (dist < this.genome.size * 2 && this.attackCooldown === 0) {
            this.attackTarget = target;
        }
    }
    
    /**
     * Випадкове вбивство (для дуже агресивних)
     */
    tryRandomKill(allUnits) {
        const nearbyUnits = allUnits.filter(u => 
            u.id !== this.id && 
            u.alive && 
            this.distanceTo(u) < this.genome.size * 3
        );
        
        if (nearbyUnits.length > 0 && this.attackCooldown === 0) {
            const victim = nearbyUnits[Math.floor(Math.random() * nearbyUnits.length)];
            this.attackTarget = victim;
        }
    }
    
    /**
     * Знайти ціль для атаки
     */
    findAttackTarget(allUnits) {
        const targets = allUnits.filter(u =>
            u.id !== this.id &&
            u.alive &&
            u.genome.strength < this.genome.strength && // Атакуємо слабших
            this.distanceTo(u) < this.genome.sensing
        );
        
        if (targets.length === 0) return null;
        
        // Вибираємо найближчого слабшого
        return targets.sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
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
     * Отримати поточну фазу життя
     * @returns {string} фаза життя
     */
    getLifePhase() {
        const ageRatio = this.age / this.maxLifespan;
        
        if (ageRatio < this.childPhaseEnd) return LifePhase.CHILD;
        if (ageRatio < this.youngPhaseEnd) return LifePhase.YOUNG;
        if (ageRatio < this.adultPhaseEnd) return LifePhase.ADULT;
        return LifePhase.ELDER;
    }
    
    /**
     * Створити випадковий геном
     * @param {object} baseGenome - базовий геном для варіацій (опціонально)
     * @param {number} variation - сила варіації від базового (0-1)
     * @returns {object} геном з параметрами
     */
    createRandomGenome(baseGenome = null, variation = 1.0) {
        if (baseGenome && variation < 1.0) {
            // Створюємо варіацію від базового геному
            const vary = (base, min, max, scale = 1) => {
                const delta = (Math.random() - 0.5) * 2 * variation * scale;
                return this.p.constrain(base + delta, min, max);
            };
            
            return {
                size: vary(baseGenome.size, 4, 12, 2),
                speed: vary(baseGenome.speed, 0.3, 1.5, 0.3),
                sensing: vary(baseGenome.sensing, 30, 60, 8),
                aggression: vary(baseGenome.aggression, 0, 1, 0.2),
                strength: vary(baseGenome.strength, 0.3, 1, 0.15),
                endurance: vary(baseGenome.endurance, 0.3, 1, 0.15),
                hue: (baseGenome.hue + (Math.random() - 0.5) * variation * 40 + 360) % 360,
                generation: 0
            };
        }
        
        // Повністю випадковий геном
        return {
            size: this.p.random(4, 12),        // Розмір: 4-12 (менші юніти)
            speed: this.p.random(0.3, 1.5),    // Швидкість: 0.3-1.5
            sensing: this.p.random(30, 60),    // Радіус сприйняття: 30-60
            aggression: this.p.random(0, 1),   // Агресивність: 0-1
            strength: this.p.random(0.3, 1),   // Сила: 0.3-1 (впливає на урон)
            endurance: this.p.random(0.3, 1),  // Витривалість: 0.3-1 (зменшує отриманий урон)
            hue: this.p.random(0, 360),        // Колір: 0-360
            generation: 0
        };
    }
    
    /**
     * Створити базовий геном для початкової популяції (середні значення)
     * @param {object} p - p5.js instance
     * @returns {object} базовий геном
     */
    static createBaseGenome(p) {
        return {
            size: p.random(6, 9),           // Середній розмір
            speed: p.random(0.7, 1.1),      // Середня швидкість
            sensing: p.random(40, 50),      // Середнє сприйняття
            aggression: p.random(0.3, 0.5), // Помірна агресивність
            strength: p.random(0.5, 0.7),   // Середня сила
            endurance: p.random(0.5, 0.7),  // Середня витривалість
            hue: p.random(0, 360),          // Випадковий базовий колір
            generation: 0
        };
    }
    
    /**
     * Перевірка чи курсор миші над юнітом
     * @param {number} mx - координата X миші
     * @param {number} my - координата Y миші
     * @returns {boolean} чи курсор над юнітом
     */
    isMouseOver(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < this.genome.size + 5;
    }
    
    /**
     * Отримати інформацію про юніта для tooltip
     * @returns {object} інформація про юніта
     */
    getInfo() {
        const phase = this.getLifePhase();
        const phaseNames = {
            [LifePhase.CHILD]: 'Дитина',
            [LifePhase.YOUNG]: 'Молодий',
            [LifePhase.ADULT]: 'Дорослий',
            [LifePhase.ELDER]: 'Старий'
        };
        
        // Інформація про віруси з силою
        const activeViruses = this.getActiveViruses();
        const carrierViruses = this.getCarrierViruses();
        const virusNames = this.viruses.map(v => {
            const info = VirusInfo[v.type];
            const isActive = this.isVirusActive(v);
            const suffix = isActive ? '' : ' (носій)';
            const strength = v.strength ? ` x${v.strength.toFixed(1)}` : '';
            const mutated = v.mutated ? ' 🔀' : '';
            return info ? `${info.emoji} ${info.name}${strength}${mutated}${suffix}` : v.type;
        });
        
        // Назва поточної дії
        const actionNames = {
            'wander': '🚶 Блукає',
            'seek_food': '🍖 Шукає їжу',
            'seek_partner': '💕 Шукає пару',
            'flee': '🏃 Тікає',
            'attack': '⚔️ Атакує',
            'help': '🤝 Допомагає',
            'farm': '🌾 Фермерство',
            'craft': '🔨 Крафтить',
            'gather': '📦 Збирає ресурси',
            'cooperate': '👥 Кооперується'
        };
        
        // Інформація про зброю
        const weaponNames = {
            'club': '🪵 Дубинка',
            'spear': '🗡️ Спис',
            'bow': '🏹 Лук'
        };
        const weaponInfo = this.weapon ? 
            `${weaponNames[this.weapon.type] || this.weapon.type} (${this.weapon.durability})` : 
            'Немає';
        
        return {
            // ПІБ та ID
            id: this.id,
            fullName: this.name.fullName,
            firstName: this.name.firstName,
            surname: this.name.surname,
            patronymic: this.name.patronymic,
            // Основна інформація
            gender: this.gender === 'male' ? 'Чоловік ♂' : 'Жінка ♀',
            phase: phaseNames[phase],
            generation: this.generation,
            age: Math.floor(this.age / 60), // у секундах
            lifespan: Math.floor((this.lifespan / this.maxLifespan) * 100),
            energy: Math.floor(this.energy),
            maxEnergy: Math.floor(this.maxEnergy),
            // Голод
            hunger: Math.floor(this.hunger),
            maxHunger: Math.floor(this.maxHunger),
            // Нові параметри
            intelligence: Math.floor(this.intelligence * 100),
            monogamous: this.isMonogamous ? '💍 Моногамний' : '💃 Полігамний',
            currentAction: actionNames[this.currentAction] || this.currentAction,
            helpfulness: Math.floor(this.helpfulness * 100),
            // Зброя та ресурси
            weapon: weaponInfo,
            resources: Math.floor(this.resources),
            // Гени
            size: this.genome.size.toFixed(1),
            speed: this.genome.speed.toFixed(2),
            sensing: Math.floor(this.genome.sensing),
            aggression: Math.floor(this.genome.aggression * 100),
            strength: Math.floor(this.genome.strength * 100),
            endurance: Math.floor(this.genome.endurance * 100),
            // Бойові характеристики
            attackDamage: this.getAttackDamage().toFixed(1),
            damageReduction: Math.floor(this.getDamageReduction() * 100),
            // Віруси
            viruses: virusNames,
            activeVirusCount: activeViruses.length,
            carrierVirusCount: carrierViruses.length,
            // Родинні зв'язки
            motherId: this.motherId,
            fatherId: this.fatherId,
            childrenCount: this.childrenIds.length
        };
    }
    
    /**
     * Розрахунок урону атаки
     * @returns {number} урон
     */
    getAttackDamage() {
        return this.genome.aggression * this.genome.strength * this.genome.size * 0.8;
    }
    
    /**
     * Розрахунок зменшення отриманого урону
     * @returns {number} множник зменшення (0-0.7)
     */
    getDamageReduction() {
        return this.genome.endurance * 0.7;
    }
    
    /**
     * Розрахунок генетичної схожості з іншим юнітом
     * @param {Unit} other - інший юніт
     * @returns {number} схожість від 0 (різні) до 1 (ідентичні)
     */
    getGeneticSimilarity(other) {
        if (!other || !other.genome) return 0;
        
        const g1 = this.genome;
        const g2 = other.genome;
        
        // Нормалізовані різниці для кожного гена
        const sizeDiff = Math.abs(g1.size - g2.size) / 12;           // max diff = 12
        const speedDiff = Math.abs(g1.speed - g2.speed) / 1.8;       // max diff = 1.8
        const sensingDiff = Math.abs(g1.sensing - g2.sensing) / 60;  // max diff = 60
        const aggressionDiff = Math.abs(g1.aggression - g2.aggression); // max diff = 1
        const strengthDiff = Math.abs(g1.strength - g2.strength);    // max diff = 1
        const enduranceDiff = Math.abs(g1.endurance - g2.endurance); // max diff = 1
        
        // Кругова різниця для hue (0-360)
        let hueDiff = Math.abs(g1.hue - g2.hue);
        if (hueDiff > 180) hueDiff = 360 - hueDiff;
        hueDiff /= 180; // нормалізація
        
        // Середня схожість (1 - середня різниця)
        const avgDiff = (sizeDiff + speedDiff + sensingDiff + aggressionDiff + strengthDiff + enduranceDiff + hueDiff) / 7;
        return 1 - avgDiff;
    }
    
    /**
     * Чи можуть два юніти мати дітей (генетична сумісність)
     * @param {Unit} other - потенційний партнер
     * @returns {boolean} чи сумісні генетично
     */
    isGeneticallyCompatible(other) {
        const similarity = this.getGeneticSimilarity(other);
        // Мінімальна схожість 40% для розмноження
        return similarity >= 0.4;
    }
    
    /**
     * Soft mutation - плавна зміна генів протягом життя
     * @param {number} time - поточний час
     */
    softMutate(time) {
        const driftStrength = 0.002;
        
        // Шум для кожного гена з унікальним офсетом
        const sizeNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 1
        );
        const speedNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 2
        );
        const sensingNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 3
        );
        const aggressionNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 4
        );
        const hueNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 5
        );
        const strengthNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 6
        );
        const enduranceNoise = this.noiseManager.getGeneNoise(
            this.x + this.seedX, this.y + this.seedY, time + this.seedT, 7
        );
        
        // Застосування дрейфу (менші межі для менших юнітів)
        this.genome.size = this.p.constrain(this.genome.size + sizeNoise * driftStrength * 5, 3, 15);
        this.genome.speed = this.p.constrain(this.genome.speed + speedNoise * driftStrength, 0.2, 2.0);
        this.genome.sensing = this.p.constrain(this.genome.sensing + sensingNoise * driftStrength * 15, 20, 80);
        this.genome.aggression = this.p.constrain(this.genome.aggression + aggressionNoise * driftStrength * 0.5, 0, 1);
        this.genome.strength = this.p.constrain(this.genome.strength + strengthNoise * driftStrength * 0.3, 0.1, 1);
        this.genome.endurance = this.p.constrain(this.genome.endurance + enduranceNoise * driftStrength * 0.3, 0.1, 1);
        this.genome.hue = (this.genome.hue + hueNoise * driftStrength * 50 + 360) % 360;
    }
    
    /**
     * Оновлення позиції та стану юніта
     * @param {number} time - поточний час
     * @param {number} width - ширина полотна
     * @param {number} height - висота полотна
     * @param {Array} allUnits - всі юніти для взаємодії
     * @param {number} padding - відступ від меж (опціонально)
     * @param {Array} plants - рослини для їжі
     * @param {Array} animals - тварини для полювання
     */
    update(time, width, height, allUnits = [], padding = 10, plants = [], animals = []) {
        if (!this.alive) return;
        
        this.age++;
        this.lifespan--;
        this.blinkTimer++;
        
        // Зменшення кулдаунів
        if (this.attackCooldown > 0) this.attackCooldown--;
        if (this.actionCooldown > 0) this.actionCooldown--;
        
        // Голод зростає
        this.hunger = Math.min(this.maxHunger, this.hunger + this.hungerRate);
        
        // Застосування ефектів вірусів кожні 30 кадрів
        if (this.age % 30 === 0 && this.viruses.length > 0) {
            this.applyVirusEffects();
        }
        
        // Смерть від старості
        if (this.lifespan <= 0) {
            this.alive = false;
            return;
        }
        
        // Смерть від голоду
        if (this.hunger >= this.maxHunger) {
            this.energy -= 0.3; // Втрата енергії від голоду
        }
        
        // Soft mutation кожні кілька кадрів
        if (this.age % 30 === 0) {
            this.softMutate(time);
        }
        
        // Зберігаємо padding для використання в русі
        this.boundaryPadding = padding;
        
        // ===== AI ЛОГІКА =====
        if (this.actionCooldown <= 0) {
            this.decideAction(allUnits, plants, animals);
            this.actionCooldown = 30; // Приймаємо рішення кожні 30 кадрів
        }
        
        // Виконання дії
        this.executeAction(allUnits, plants, animals);
        
        // Випадкове вбивство (для дуже агресивних)
        if (this.randomKillChance > 0 && Math.random() < this.randomKillChance) {
            this.tryRandomKill(allUnits);
        }
        
        // Розрахунок соціальних сил (групування та агресія) - модифіковано для анти-скупчення
        this.calculateSocialForces(allUnits);
        
        // ===== ПОКРАЩЕНИЙ PATHFINDING =====
        this.updateMovement(time, width, height);
        
        // Відбивання від меж екрану з урахуванням padding
        const margin = this.genome.size + (this.boundaryPadding || 10);
        if (this.x < margin) {
            this.x = margin;
            this.angle = Math.PI - this.angle;
        }
        if (this.x > width - margin) {
            this.x = width - margin;
            this.angle = Math.PI - this.angle;
        }
        if (this.y < margin) {
            this.y = margin;
            this.angle = -this.angle;
        }
        if (this.y > height - margin) {
            this.y = height - margin;
            this.angle = -this.angle;
        }
        
        // Споживання енергії (більші та швидші споживають більше)
        const movementCost = this.genome.speed * 0.02 + this.genome.size * 0.005;
        // Агресивні юніти споживають більше енергії
        const aggressionCost = this.genome.aggression * 0.01;
        this.energy -= movementCost + aggressionCost;
        
        // Отримання енергії з енергетичного поля
        const energyField = this.noiseManager.getEnergyField(this.x, this.y, time);
        this.energy += energyField * 0.3;
        
        // Обмеження енергії
        this.energy = this.p.constrain(this.energy, 0, this.maxEnergy);
        
        // Смерть від голоду
        if (this.energy <= 0) {
            this.alive = false;
        }
    }
    
    /**
     * Розрахунок соціальних сил для групування та агресії
     * @param {Array} allUnits - всі юніти
     */
    calculateSocialForces(allUnits) {
        this.socialForceX = 0;
        this.socialForceY = 0;
        
        if (!allUnits || allUnits.length === 0) return;
        
        let mostDifferentUnit = null;
        let lowestSimilarity = 1;
        let nearbyCount = 0; // Лічильник юнітів поруч для анти-скупчення
        
        for (const other of allUnits) {
            if (other === this || !other.alive) continue;
            
            const dx = other.x - this.x;
            const dy = other.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Ігноруємо юнітів поза радіусом сприйняття
            if (dist > this.genome.sensing || dist < 0.1) continue;
            
            const similarity = this.getGeneticSimilarity(other);
            
            // Нормалізований напрямок до іншого юніта
            const nx = dx / dist;
            const ny = dy / dist;
            
            // Сила залежить від відстані (ближче = сильніше)
            const distanceFactor = 1 - (dist / this.genome.sensing);
            
            // ===== АНТИ-СКУПЧЕННЯ =====
            // Сильне відштовхування при дуже близькій відстані
            if (dist < this.genome.size * 4) {
                nearbyCount++;
                const crowdingRepulsion = (1 - dist / (this.genome.size * 4)) * 0.8;
                this.socialForceX -= nx * crowdingRepulsion;
                this.socialForceY -= ny * crowdingRepulsion;
            }
            
            if (similarity > 0.5) {
                // Притягуємось до схожих юнітів (групування) - але слабше
                const attractionStrength = (similarity - 0.5) * 2 * distanceFactor * 0.15; // Зменшено з 0.3
                this.socialForceX += nx * attractionStrength;
                this.socialForceY += ny * attractionStrength;
            } else {
                // Відштовхуємось від несхожих
                const repulsionStrength = (0.5 - similarity) * 2 * distanceFactor * 0.2;
                this.socialForceX -= nx * repulsionStrength;
                this.socialForceY -= ny * repulsionStrength;
            }
            
            // Знаходимо найбільш відмінного юніта для агресії
            if (similarity < lowestSimilarity) {
                lowestSimilarity = similarity;
                mostDifferentUnit = other;
            }
        }
        
        // Додаткове розсіювання якщо забагато юнітів поруч
        if (nearbyCount > 5) {
            const disperseStrength = (nearbyCount - 5) * 0.1;
            // Випадковий напрямок розсіювання
            const randomAngle = Math.random() * Math.PI * 2;
            this.socialForceX += Math.cos(randomAngle) * disperseStrength;
            this.socialForceY += Math.sin(randomAngle) * disperseStrength;
        }
        
        // Агресія до найбільш відмінного юніта
        if (this.genome.aggression > 0.5 && mostDifferentUnit && lowestSimilarity < 0.3) {
            this.attackTarget = mostDifferentUnit;
            
            // Рухаємось до цілі для атаки
            const dx = mostDifferentUnit.x - this.x;
            const dy = mostDifferentUnit.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 0.1) {
                const attackStrength = this.genome.aggression * 0.5;
                this.socialForceX += (dx / dist) * attackStrength;
                this.socialForceY += (dy / dist) * attackStrength;
            }
            
            // Атака якщо близько
            if (dist < this.genome.size * 2 && this.attackCooldown === 0) {
                this.attack(mostDifferentUnit);
            }
        } else {
            this.attackTarget = null;
        }
    }
    
    /**
     * Атакувати іншого юніта
     * @param {Unit} target - ціль атаки
     */
    attack(target) {
        if (!target || !target.alive) return;
        
        // Урон залежить від агресивності, сили та розміру
        let baseDamage = this.getAttackDamage();
        
        // Бонус від зброї
        if (this.weapon) {
            baseDamage += this.weapon.damage;
            this.weapon.durability--;
            if (this.weapon.durability <= 0) {
                this.weapon = null; // Зброя зламалась
            }
        }
        
        // Зменшення урону завдяки витривалості цілі
        const damageReduction = target.getDamageReduction();
        const actualDamage = baseDamage * (1 - damageReduction);
        
        // Завдаємо урон
        target.energy -= actualDamage;
        
        // Витрата енергії на атаку (залежить від сили)
        this.energy -= baseDamage * 0.2;
        
        // Кулдаун атаки (швидші юніти атакують частіше)
        this.attackCooldown = Math.floor(60 / (0.5 + this.genome.speed * 0.5));
        
        // Якщо ціль помирає від атаки - отримуємо частину енергії
        if (target.energy <= 0) {
            target.alive = false;
            target.killedBy = this; // Позначаємо хто вбив
            // Зберігаємо позицію смерті
            target.deathPosition = { x: target.x, y: target.y };
            // Отримуємо енергію пропорційну розміру та силі жертви
            const energyGain = target.genome.size * 2 + target.genome.strength * 10;
            this.energy += energyGain;
            this.energy = Math.min(this.energy, this.maxEnergy);
        }
    }
    
    /**
     * Нормалізація кута до [-PI, PI]
     */
    normalizeAngle(angle) {
        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;
        return angle;
    }
    
    /**
     * Інтерполяція між двома кутами
     */
    lerpAngle(a, b, t) {
        const diff = this.normalizeAngle(b - a);
        return a + diff * t;
    }
    
    /**
     * Перевірка можливості розмноження
     * @param {number} reproCost - вартість розмноження
     * @param {Unit} partner - партнер для розмноження (опціонально)
     * @returns {boolean} чи може розмножитись
     */
    canReproduce(reproCost, partner = null) {
        // Базові умови
        if (!this.alive || this.energy <= reproCost) {
            return false;
        }
        
        // Перевірка фази життя - тільки YOUNG та ADULT можуть розмножуватись
        const phase = this.getLifePhase();
        if (phase === LifePhase.CHILD || phase === LifePhase.ELDER) {
            return false;
        }
        
        // Якщо є партнер - додаткові перевірки
        if (partner) {
            // Потрібен партнер протилежної статі
            if (partner.gender === this.gender) {
                return false;
            }
            
            // Партнер також повинен бути у відповідній фазі
            const partnerPhase = partner.getLifePhase();
            if (partnerPhase === LifePhase.CHILD || partnerPhase === LifePhase.ELDER) {
                return false;
            }
            
            // Перевірка генетичної сумісності
            if (!this.isGeneticallyCompatible(partner)) {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * Створити дитину з мутованим геномом
     * @param {number} mutationStrength - сила мутації
     * @param {number} reproCost - вартість енергії
     * @param {number} time - поточний час
     * @param {Unit} partner - партнер (опціонально)
     * @returns {object} об'єкт з дитиною та подіями вірусів
     */
    reproduce(mutationStrength, reproCost, time, partner = null) {
        // Витрата енергії
        this.energy -= reproCost;
        
        // Втрата часу життя при народженні (200-400 кадрів)
        const lifespanCost = Math.floor(200 + Math.random() * 200);
        this.lifespan = Math.max(100, this.lifespan - lifespanCost);
        
        // Якщо є партнер, він також втрачає енергію та час життя
        if (partner) {
            partner.energy -= reproCost * 0.5;
            partner.lifespan = Math.max(100, partner.lifespan - lifespanCost * 0.5);
        }
        
        // Мутований геном (змішаний якщо є партнер)
        const childGenome = this.mutateGenome(mutationStrength, time, partner);
        
        // Позиція дитини поруч з батьком
        const offsetAngle = Math.random() * Math.PI * 2;
        const offsetDist = this.genome.size + 10;
        const childX = this.p.constrain(this.x + Math.cos(offsetAngle) * offsetDist, 10, this.p.width - 10);
        const childY = this.p.constrain(this.y + Math.sin(offsetAngle) * offsetDist, 10, this.p.height - 10);
        
        // Випадкова стать для дитини
        const childGender = Math.random() < 0.5 ? 'male' : 'female';
        
        // Обробка вірусів для дитини
        const virusResult = this.processVirusInheritance(partner, childGender);
        
        // Визначаємо батька та матір
        const mother = this.gender === 'female' ? this : partner;
        const father = this.gender === 'male' ? this : partner;
        
        // Розрахунок інтелекту дитини (успадковується + бонус за покоління)
        const parentIntelligence = ((this.intelligence || 0.1) + (partner?.intelligence || 0.1)) / 2;
        const sensingBonus = ((this.genome.sensing || 30) + (partner?.genome?.sensing || 30)) / 200;
        const generationBonus = childGenome.generation * 0.015;
        const childIntelligence = Math.min(1.0, parentIntelligence * 0.8 + sensingBonus * 0.2 + generationBonus + Math.random() * 0.05);
        
        // Інформація про батьків для ПІБ та інтелекту
        const parentInfo = {
            motherId: mother?.id || null,
            fatherId: father?.id || null,
            fatherFirstName: father?.name?.firstName || null,
            surname: father?.name?.surname || mother?.name?.surname || null,
            intelligence: childIntelligence,
            isMonogamous: (this.isMonogamous && (partner?.isMonogamous ?? true)) || Math.random() < 0.5,
            helpfulness: ((this.helpfulness || 0.5) + (partner?.helpfulness || 0.5)) / 2 + (Math.random() - 0.5) * 0.2
        };
        
        const child = new Unit(childX, childY, childGenome, this.noiseManager, this.p, childGender, virusResult.viruses, parentInfo);
        
        // Встановлюємо успадковані параметри
        child.intelligence = parentInfo.intelligence;
        child.isMonogamous = parentInfo.isMonogamous;
        child.helpfulness = Math.max(0, Math.min(1, parentInfo.helpfulness));
        
        // Встановлюємо партнера для моногамних батьків
        if (this.isMonogamous && partner?.isMonogamous) {
            if (!this.partnerId) this.partnerId = partner?.id;
            if (partner && !partner.partnerId) partner.partnerId = this.id;
        }
        
        // Додаємо дитину до списку дітей батьків
        this.childrenIds.push(child.id);
        if (partner) {
            partner.childrenIds.push(child.id);
        }
        
        // Повертаємо дитину та події вірусів для логування
        return {
            child: child,
            virusEvents: virusResult.events
        };
    }
    
    /**
     * Обробка успадкування вірусів та створення нових
     * @param {Unit} partner - партнер
     * @param {string} childGender - стать дитини
     * @returns {object} віруси та події
     */
    processVirusInheritance(partner, childGender) {
        const childViruses = [];
        const events = [];
        
        // Збираємо віруси від обох батьків
        const allParentViruses = [...this.viruses];
        if (partner) {
            for (const virus of partner.viruses) {
                if (!allParentViruses.some(v => v.type === virus.type)) {
                    allParentViruses.push(virus);
                }
            }
        }
        
        // Шанс успадкування кожного вірусу - 70%
        for (const virus of allParentViruses) {
            if (Math.random() < 0.7) {
                // Перевіряємо чи вірус мутує при передачі
                const mutatedVirus = this.mutateVirus(virus, childGender);
                
                if (mutatedVirus.mutated) {
                    // Вірус мутував!
                    if (mutatedVirus.virus !== null) {
                        // Додаємо мутований вірус
                        childViruses.push(mutatedVirus.virus);
                    }
                    // В будь-якому випадку логуємо подію (включно зі знищенням)
                    events.push({
                        type: 'virus_mutation',
                        message: mutatedVirus.message
                    });
                } else {
                    // Вірус успадкований без змін
                    const inheritedVirus = {
                        type: virus.type,
                        targetGender: virus.targetGender,
                        strength: virus.strength || 1.0,
                        inherited: true
                    };
                    childViruses.push(inheritedVirus);
                    
                    const info = VirusInfo[virus.type];
                    const fromWho = this.viruses.some(v => v.type === virus.type) ? 'мати' : 'батько';
                    events.push({
                        type: 'virus_inherited',
                        message: `${info.emoji} Вірус "${info.name}" успадковано від ${fromWho}`
                    });
                }
            }
        }
        
        // Шанс створення НОВОГО вірусу - 3%
        if (Math.random() < 0.03) {
            const virusTypes = Object.values(VirusType).filter(v => v !== null);
            const existingTypes = childViruses.map(v => v.type);
            const availableTypes = virusTypes.filter(t => !existingTypes.includes(t));
            
            if (availableTypes.length > 0) {
                const newVirusType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                
                // Випадково визначаємо на яку стать діє вірус
                // 40% - на чоловіків, 40% - на жінок, 20% - на всіх
                let targetGender = null;
                const genderRoll = Math.random();
                if (genderRoll < 0.4) {
                    targetGender = 'male';
                } else if (genderRoll < 0.8) {
                    targetGender = 'female';
                }
                // інакше null - діє на всіх
                
                const newVirus = {
                    type: newVirusType,
                    targetGender: targetGender,
                    strength: 0.5 + Math.random() * 0.5, // Початкова сила 0.5-1.0
                    inherited: false
                };
                childViruses.push(newVirus);
                
                const info = VirusInfo[newVirusType];
                const targetText = targetGender === 'male' ? '(діє на ♂)' : 
                                  targetGender === 'female' ? '(діє на ♀)' : '(діє на всіх)';
                events.push({
                    type: 'virus_new',
                    message: `🧪 НОВИЙ ВІРУС! "${info.name}" ${targetText} мутував у дитини!`
                });
            }
        }
        
        // Шанс деградації генів (без вірусу) - 5%
        if (Math.random() < 0.05 && childViruses.length === 0) {
            // Випадкова деградація одного гена
            events.push({
                type: 'gene_degradation',
                message: `⚠️ Генетична деградація при народженні`
            });
        }
        
        return {
            viruses: childViruses,
            events: events
        };
    }
    
    /**
     * Мутація вірусу при передачі
     * @param {object} virus - вірус батька
     * @param {string} childGender - стать дитини
     * @returns {object} результат мутації
     */
    mutateVirus(virus, childGender) {
        const info = VirusInfo[virus.type];
        const virusTypes = Object.values(VirusType).filter(v => v !== null);
        
        // Шанс мутації вірусу - 15%
        if (Math.random() > 0.15) {
            return { mutated: false };
        }
        
        // Визначаємо тип мутації
        const mutationType = Math.random();
        
        if (mutationType < 0.25) {
            // 25% - Зміна цільової статі
            let newTargetGender = virus.targetGender;
            const genderRoll = Math.random();
            if (virus.targetGender === null) {
                // Був на всіх -> стає специфічним
                newTargetGender = genderRoll < 0.5 ? 'male' : 'female';
            } else if (genderRoll < 0.3) {
                // Специфічний -> на всіх
                newTargetGender = null;
            } else {
                // Зміна статі
                newTargetGender = virus.targetGender === 'male' ? 'female' : 'male';
            }
            
            const targetText = newTargetGender === 'male' ? '♂' : 
                              newTargetGender === 'female' ? '♀' : 'всіх';
            const oldTargetText = virus.targetGender === 'male' ? '♂' : 
                                 virus.targetGender === 'female' ? '♀' : 'всіх';
            
            return {
                mutated: true,
                virus: {
                    type: virus.type,
                    targetGender: newTargetGender,
                    strength: virus.strength || 1.0,
                    inherited: true,
                    mutated: true
                },
                message: `🔀 Вірус "${info.name}" мутував: ${oldTargetText} → ${targetText}`
            };
            
        } else if (mutationType < 0.50) {
            // 25% - Посилення вірусу
            const newStrength = Math.min(2.0, (virus.strength || 1.0) * (1.1 + Math.random() * 0.3));
            
            return {
                mutated: true,
                virus: {
                    type: virus.type,
                    targetGender: virus.targetGender,
                    strength: newStrength,
                    inherited: true,
                    mutated: true
                },
                message: `📈 Вірус "${info.name}" посилився! (x${newStrength.toFixed(2)})`
            };
            
        } else if (mutationType < 0.70) {
            // 20% - Ослаблення вірусу
            const newStrength = Math.max(0.3, (virus.strength || 1.0) * (0.6 + Math.random() * 0.2));
            
            return {
                mutated: true,
                virus: {
                    type: virus.type,
                    targetGender: virus.targetGender,
                    strength: newStrength,
                    inherited: true,
                    mutated: true
                },
                message: `📉 Вірус "${info.name}" ослаб (x${newStrength.toFixed(2)})`
            };
            
        } else if (mutationType < 0.90) {
            // 20% - Трансформація в інший тип вірусу
            const otherTypes = virusTypes.filter(t => t !== virus.type);
            if (otherTypes.length > 0) {
                const newType = otherTypes[Math.floor(Math.random() * otherTypes.length)];
                const newInfo = VirusInfo[newType];
                
                return {
                    mutated: true,
                    virus: {
                        type: newType,
                        targetGender: virus.targetGender,
                        strength: (virus.strength || 1.0) * 0.8, // Трохи слабший після трансформації
                        inherited: true,
                        mutated: true
                    },
                    message: `🔄 Вірус "${info.name}" трансформувався в "${newInfo.name}"!`
                };
            }
            return { mutated: false };
            
        } else {
            // 10% - Вірус зникає (імунітет)
            return {
                mutated: true,
                virus: null, // Вірус не передається
                message: `✨ Вірус "${info.name}" знищено імунітетом!`
            };
        }
    }
    
    /**
     * Мутація геному для дитини
     * @param {number} strength - сила мутації
     * @param {number} time - поточний час
     * @param {Unit} partner - партнер (опціонально)
     * @returns {object} мутований геном
     */
    mutateGenome(strength, time, partner = null) {
        const mutate = (value, partnerValue, min, max, scale = 1) => {
            // Якщо є партнер - змішуємо гени
            let baseValue = value;
            if (partnerValue !== null) {
                baseValue = Math.random() < 0.5 ? value : partnerValue;
            }
            
            const noise = this.noiseManager.getGeneNoise(
                this.x + Math.random() * 100,
                this.y + Math.random() * 100,
                time + Math.random() * 100,
                Math.random() * 10
            );
            return this.p.constrain(baseValue + noise * strength * scale, min, max);
        };
        
        const pg = partner ? partner.genome : null;
        
        return {
            size: mutate(this.genome.size, pg?.size, 3, 15, 10),
            speed: mutate(this.genome.speed, pg?.speed, 0.2, 2.0, 1),
            sensing: mutate(this.genome.sensing, pg?.sensing, 20, 80, 15),
            aggression: mutate(this.genome.aggression, pg?.aggression, 0, 1, 0.5),
            strength: mutate(this.genome.strength, pg?.strength, 0.1, 1, 0.4),
            endurance: mutate(this.genome.endurance, pg?.endurance, 0.1, 1, 0.4),
            hue: (this.genome.hue + (pg ? (pg.hue - this.genome.hue) * 0.5 : 0) + (Math.random() - 0.5) * strength * 50 + 360) % 360,
            generation: this.generation
        };
    }
    
    /**
     * Розрахунок fitness для природного відбору
     * @returns {number} значення fitness
     */
    getFitness() {
        return this.energy + this.lifespan * 0.01 + this.age * 0.005;
    }
    
    /**
     * Отримати відсоток залишку життя
     * @returns {number} від 0 до 1
     */
    getLifespanRatio() {
        return this.lifespan / this.maxLifespan;
    }
    
    /**
     * Відображення юніта
     */
    draw() {
        if (!this.alive) return;
        
        const p = this.p;
        
        p.push();
        p.translate(this.x, this.y);
        p.rotate(this.angle);
        
        // Колір на основі hue та статі
        // Чоловіки трохи яскравіші, жінки більш пастельні
        const genderSatMod = this.gender === 'male' ? 1.0 : 0.8;
        const saturation = (70 + this.genome.aggression * 30) * genderSatMod;
        const brightness = 60 + (this.energy / this.maxEnergy) * 40;
        
        p.colorMode(p.HSB, 360, 100, 100, 100);
        
        // Відображення лінії агресії до цілі
        if (this.attackTarget && this.genome.aggression > 0.5) {
            p.rotate(-this.angle); // Скасувати обертання для лінії
            p.stroke(0, 100, 100, 50); // Червона лінія
            p.strokeWeight(1);
            p.line(0, 0, this.attackTarget.x - this.x, this.attackTarget.y - this.y);
            p.rotate(this.angle); // Повернути обертання
        }
        
        // Коло сприйняття (прозоре)
        p.noFill();
        p.stroke(this.genome.hue, 30, 50, 15);
        p.strokeWeight(1);
        p.ellipse(0, 0, this.genome.sensing * 2, this.genome.sensing * 2);
        
        // Індикатор часу життя (зовнішнє коло)
        const lifespanRatio = this.getLifespanRatio();
        const lifespanHue = lifespanRatio * 120; // Від червоного (0) до зеленого (120)
        p.stroke(lifespanHue, 70, 70, 60);
        p.strokeWeight(2);
        p.arc(0, 0, this.genome.size * 2 + 16, this.genome.size * 2 + 16, 0, p.TWO_PI * lifespanRatio);
        
        // Енергетичне коло (внутрішнє)
        const energyRatio = this.energy / this.maxEnergy;
        p.stroke(this.genome.hue, saturation, brightness, 50);
        p.strokeWeight(2);
        p.arc(0, 0, this.genome.size * 2 + 8, this.genome.size * 2 + 8, 0, p.TWO_PI * energyRatio);
        
        // Основне тіло - форма залежить від агресивності
        p.fill(this.genome.hue, saturation, brightness, 90);
        p.stroke(this.genome.hue, saturation, brightness - 20);
        p.strokeWeight(1);
        
        const aggression = this.genome.aggression;
        const size = this.genome.size;
        
        // Масштаб залежить від фази життя
        const phase = this.getLifePhase();
        let sizeScale = 1;
        if (phase === LifePhase.CHILD) sizeScale = 0.6;
        else if (phase === LifePhase.YOUNG) sizeScale = 0.85;
        else if (phase === LifePhase.ELDER) sizeScale = 0.9;
        
        const scaledSize = size * sizeScale;
        
        if (aggression < 0.33) {
            // Гладка форма - еліпс
            p.ellipse(0, 0, scaledSize * 2, scaledSize * 1.5);
        } else if (aggression < 0.66) {
            // Середня форма - багатокутник
            this.drawPolygon(0, 0, scaledSize, 6 + Math.floor(aggression * 6));
        } else {
            // Гостра форма - зірка
            this.drawStar(0, 0, scaledSize * 0.5, scaledSize, 5 + Math.floor(aggression * 4));
        }
        
        // Символ фази життя
        p.fill(255, 255, 255, 70);
        p.noStroke();
        p.textSize(scaledSize * 0.5);
        p.textAlign(p.CENTER, p.CENTER);
        let phaseSymbol = '';
        if (phase === LifePhase.CHILD) phaseSymbol = '👶';
        else if (phase === LifePhase.YOUNG) phaseSymbol = '🌱';
        else if (phase === LifePhase.ADULT) phaseSymbol = '✦';
        else if (phase === LifePhase.ELDER) phaseSymbol = '👴';
        
        // Символ статі + фази
        const genderSymbol = this.gender === 'male' ? '♂' : '♀';
        p.textSize(scaledSize * 0.4);
        p.text(genderSymbol, 0, -scaledSize * 0.15);
        
        // Око
        const isBlinking = this.blinkTimer % 100 < 5;
        if (!isBlinking) {
            const eyeX = scaledSize * this.eyeOffset;
            const eyeY = scaledSize * 0.2;
            
            // Біле око (червоне якщо атакує)
            if (this.attackTarget && this.attackCooldown > 40) {
                p.fill(0, 80, 100); // Червоне око при атаці
            } else {
                p.fill(255);
            }
            p.noStroke();
            p.ellipse(eyeX, eyeY, scaledSize * 0.4, scaledSize * 0.3);
            
            // Зіниця
            p.fill(0);
            p.ellipse(eyeX + scaledSize * 0.03, eyeY, scaledSize * 0.15, scaledSize * 0.15);
            
            // Блік
            p.fill(255);
            p.ellipse(eyeX + scaledSize * 0.07, eyeY - scaledSize * 0.03, scaledSize * 0.06, scaledSize * 0.06);
        } else {
            // Заплющене око
            p.stroke(0);
            p.strokeWeight(1);
            const eyeX = scaledSize * this.eyeOffset;
            const eyeY = scaledSize * 0.2;
            p.line(eyeX - scaledSize * 0.1, eyeY, eyeX + scaledSize * 0.1, eyeY);
        }
        
        // Індикатор вірусів (маленькі точки навколо юніта)
        if (this.viruses.length > 0) {
            p.rotate(-this.angle); // Скасувати обертання
            const activeViruses = this.getActiveViruses();
            const carrierViruses = this.getCarrierViruses();
            
            // Активні віруси - червоні точки
            for (let i = 0; i < activeViruses.length; i++) {
                const angle = (i / Math.max(activeViruses.length, 1)) * p.TWO_PI;
                const vx = Math.cos(angle) * (scaledSize + 8);
                const vy = Math.sin(angle) * (scaledSize + 8);
                p.fill(0, 100, 100, 80); // Червоний
                p.noStroke();
                p.ellipse(vx, vy, 4, 4);
            }
            
            // Віруси-носії - жовті точки
            for (let i = 0; i < carrierViruses.length; i++) {
                const angle = (i / Math.max(carrierViruses.length, 1)) * p.TWO_PI + p.PI;
                const vx = Math.cos(angle) * (scaledSize + 8);
                const vy = Math.sin(angle) * (scaledSize + 8);
                p.fill(60, 100, 100, 60); // Жовтий
                p.noStroke();
                p.ellipse(vx, vy, 3, 3);
            }
        }
        
        p.pop();
    }
    
    /**
     * Малювання багатокутника
     */
    drawPolygon(x, y, radius, sides) {
        const p = this.p;
        p.beginShape();
        for (let i = 0; i < sides; i++) {
            const angle = (p.TWO_PI / sides) * i - p.HALF_PI;
            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;
            p.vertex(px, py);
        }
        p.endShape(p.CLOSE);
    }
    
    /**
     * Малювання зірки
     */
    drawStar(x, y, radius1, radius2, points) {
        const p = this.p;
        const angle = p.TWO_PI / points;
        const halfAngle = angle / 2;
        
        p.beginShape();
        for (let i = 0; i < points; i++) {
            const a = angle * i - p.HALF_PI;
            let px = x + Math.cos(a) * radius2;
            let py = y + Math.sin(a) * radius2;
            p.vertex(px, py);
            
            px = x + Math.cos(a + halfAngle) * radius1;
            py = y + Math.sin(a + halfAngle) * radius1;
            p.vertex(px, py);
        }
        p.endShape(p.CLOSE);
    }
    
    // ===== ПОКРАЩЕНИЙ PATHFINDING =====
    
    /**
     * Оновлення руху з покращеним pathfinding
     */
    updateMovement(time, width, height) {
        // Ініціалізуємо стан руху якщо ще не існує
        if (!this.movementState) {
            this.movementState = {
                targetX: null,
                targetY: null,
                stuckCounter: 0,
                lastX: this.x,
                lastY: this.y,
                wanderAngle: Math.random() * Math.PI * 2,
                wanderChangeTimer: 0
            };
        }
        
        const ms = this.movementState;
        
        // Перевірка чи застрягли
        const moveDistance = Math.sqrt((this.x - ms.lastX) ** 2 + (this.y - ms.lastY) ** 2);
        if (moveDistance < 0.1) {
            ms.stuckCounter++;
        } else {
            ms.stuckCounter = Math.max(0, ms.stuckCounter - 1);
        }
        ms.lastX = this.x;
        ms.lastY = this.y;
        
        // Визначаємо цільову точку
        let targetX = null;
        let targetY = null;
        let urgency = 0.5; // Наскільки терміново потрібно дістатись до цілі
        
        // Пріоритет 1: Ціль їжі
        if (this.foodTarget && this.foodTarget.alive !== false && this.hunger > 30) {
            targetX = this.foodTarget.x;
            targetY = this.foodTarget.y;
            urgency = Math.min(1.0, this.hunger / 70);
        }
        // Пріоритет 2: Ціль атаки
        else if (this.attackTarget && this.attackTarget.alive) {
            targetX = this.attackTarget.x;
            targetY = this.attackTarget.y;
            urgency = 0.8;
        }
        // Пріоритет 3: Ціль дії
        else if (this.actionTarget) {
            if (typeof this.actionTarget.x === 'number') {
                targetX = this.actionTarget.x;
                targetY = this.actionTarget.y;
                urgency = 0.6;
            }
        }
        // Пріоритет 4: Соціальні сили
        else if (Math.abs(this.socialForceX) > 0.05 || Math.abs(this.socialForceY) > 0.05) {
            targetX = this.x + this.socialForceX * 50;
            targetY = this.y + this.socialForceY * 50;
            urgency = 0.3;
        }
        
        // Визначаємо цільовий кут
        let targetAngle;
        
        if (targetX !== null && targetY !== null) {
            // Рухаємось до цілі
            const dx = targetX - this.x;
            const dy = targetY - this.y;
            targetAngle = Math.atan2(dy, dx);
            
            // Зберігаємо ціль
            ms.targetX = targetX;
            ms.targetY = targetY;
        } else {
            // Блукання з покращеним алгоритмом (без крутіння на місці)
            ms.wanderChangeTimer--;
            
            // Змінюємо напрямок рідше і плавніше
            if (ms.wanderChangeTimer <= 0 || ms.stuckCounter > 10) {
                // Використовуємо шум для плавнішого руху
                const noiseAngle = this.noiseManager.getMovementAngle(
                    this.x + this.seedX, 
                    this.y + this.seedY, 
                    time + this.seedT
                );
                
                // Плавна зміна кута (не різкий поворот)
                const angleDiff = this.normalizeAngle(noiseAngle - ms.wanderAngle);
                ms.wanderAngle += angleDiff * 0.3;
                
                // Таймер на 60-120 кадрів (рухаємось в одному напрямку довше)
                ms.wanderChangeTimer = 60 + Math.floor(Math.random() * 60);
                
                // Якщо застрягли - різкіша зміна напрямку
                if (ms.stuckCounter > 10) {
                    ms.wanderAngle += (Math.random() - 0.5) * Math.PI;
                    ms.stuckCounter = 0;
                }
            }
            
            targetAngle = ms.wanderAngle;
            ms.targetX = null;
            ms.targetY = null;
        }
        
        // Плавна зміна кута (швидше якщо терміново)
        const turnSpeed = 0.05 + urgency * 0.1;
        const angleDiff = this.normalizeAngle(targetAngle - this.angle);
        this.angle += angleDiff * turnSpeed;
        
        // Швидкість руху
        let speedMod = 1.0;
        if (this.hunger > 70) speedMod = 0.7;
        
        // Швидше рухаємось якщо терміново
        speedMod *= (0.7 + urgency * 0.3);
        
        // Модифікатор від рельєфу
        let terrainSpeedMod = 1.0;
        if (typeof window !== 'undefined' && window.getTerrainAt) {
            const terrain = window.getTerrainAt(this.x, this.y);
            terrainSpeedMod = terrain.speedModifier || 1.0;
        }
        
        // Фінальна швидкість
        const finalSpeed = this.genome.speed * speedMod * terrainSpeedMod;
        
        // Розрахунок нової позиції
        this.vx = Math.cos(this.angle) * finalSpeed;
        this.vy = Math.sin(this.angle) * finalSpeed;
        
        const newX = this.x + this.vx;
        const newY = this.y + this.vy;
        
        // Перевірка прохідності
        let canMove = true;
        if (typeof window !== 'undefined' && window.getTerrainAt) {
            const newTerrain = window.getTerrainAt(newX, newY);
            canMove = newTerrain.passable;
        }
        
        // Перевірка меж
        const margin = this.genome.size + (this.boundaryPadding || 10);
        if (newX < margin || newX > width - margin || newY < margin || newY > height - margin) {
            canMove = false;
        }
        
        if (canMove) {
            this.x = newX;
            this.y = newY;
        } else {
            // Знаходимо прохідний напрямок
            this.findAlternativePath(width, height, margin);
        }
    }
    
    /**
     * Пошук альтернативного шляху при перешкоді
     */
    findAlternativePath(width, height, margin) {
        // Пробуємо кілька напрямків
        const originalAngle = this.angle;
        const testAngles = [
            this.angle + Math.PI / 6,
            this.angle - Math.PI / 6,
            this.angle + Math.PI / 3,
            this.angle - Math.PI / 3,
            this.angle + Math.PI / 2,
            this.angle - Math.PI / 2
        ];
        
        for (const testAngle of testAngles) {
            const testX = this.x + Math.cos(testAngle) * this.genome.speed;
            const testY = this.y + Math.sin(testAngle) * this.genome.speed;
            
            // Перевірка меж
            if (testX < margin || testX > width - margin || testY < margin || testY > height - margin) {
                continue;
            }
            
            // Перевірка прохідності
            let canMove = true;
            if (typeof window !== 'undefined' && window.getTerrainAt) {
                const terrain = window.getTerrainAt(testX, testY);
                canMove = terrain.passable;
            }
            
            if (canMove) {
                this.angle = testAngle;
                this.x = testX;
                this.y = testY;
                return;
            }
        }
        
        // Якщо нікуди не можемо йти - стоїмо на місці і обертаємось
        this.angle += Math.PI / 4;
        if (this.movementState) {
            this.movementState.stuckCounter += 5;
        }
    }
}
