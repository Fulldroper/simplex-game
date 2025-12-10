/**
 * NoiseManager.js
 * Модуль для роботи з Simplex Noise
 * Використовується для генерації шуму для мутацій та руху юнітів
 */

// Вбудована реалізація Simplex Noise (оптимізована версія)
// Базується на алгоритмі Кена Перліна

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;
const F3 = 1 / 3;
const G3 = 1 / 6;

const grad3 = [
    [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
    [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
    [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
];

function buildPermutationTable() {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
        p[i] = i;
    }
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
    }
    const perm = new Uint8Array(512);
    const permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
        perm[i] = p[i & 255];
        permMod12[i] = perm[i] % 12;
    }
    return { perm, permMod12 };
}

function createNoise2DInternal(perm, permMod12) {
    return function noise2D(x, y) {
        let n0, n1, n2;
        const s = (x + y) * F2;
        const i = Math.floor(x + s);
        const j = Math.floor(y + s);
        const t = (i + j) * G2;
        const X0 = i - t;
        const Y0 = j - t;
        const x0 = x - X0;
        const y0 = y - Y0;
        
        let i1, j1;
        if (x0 > y0) { i1 = 1; j1 = 0; }
        else { i1 = 0; j1 = 1; }
        
        const x1 = x0 - i1 + G2;
        const y1 = y0 - j1 + G2;
        const x2 = x0 - 1 + 2 * G2;
        const y2 = y0 - 1 + 2 * G2;
        
        const ii = i & 255;
        const jj = j & 255;
        
        let t0 = 0.5 - x0 * x0 - y0 * y0;
        if (t0 < 0) n0 = 0;
        else {
            const gi0 = permMod12[ii + perm[jj]];
            t0 *= t0;
            n0 = t0 * t0 * (grad3[gi0][0] * x0 + grad3[gi0][1] * y0);
        }
        
        let t1 = 0.5 - x1 * x1 - y1 * y1;
        if (t1 < 0) n1 = 0;
        else {
            const gi1 = permMod12[ii + i1 + perm[jj + j1]];
            t1 *= t1;
            n1 = t1 * t1 * (grad3[gi1][0] * x1 + grad3[gi1][1] * y1);
        }
        
        let t2 = 0.5 - x2 * x2 - y2 * y2;
        if (t2 < 0) n2 = 0;
        else {
            const gi2 = permMod12[ii + 1 + perm[jj + 1]];
            t2 *= t2;
            n2 = t2 * t2 * (grad3[gi2][0] * x2 + grad3[gi2][1] * y2);
        }
        
        return 70 * (n0 + n1 + n2);
    };
}

function createNoise3DInternal(perm, permMod12) {
    return function noise3D(x, y, z) {
        let n0, n1, n2, n3;
        const s = (x + y + z) * F3;
        const i = Math.floor(x + s);
        const j = Math.floor(y + s);
        const k = Math.floor(z + s);
        const t = (i + j + k) * G3;
        const X0 = i - t;
        const Y0 = j - t;
        const Z0 = k - t;
        const x0 = x - X0;
        const y0 = y - Y0;
        const z0 = z - Z0;
        
        let i1, j1, k1, i2, j2, k2;
        if (x0 >= y0) {
            if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
            else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
            else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
        } else {
            if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
            else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
            else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        }
        
        const x1 = x0 - i1 + G3;
        const y1 = y0 - j1 + G3;
        const z1 = z0 - k1 + G3;
        const x2 = x0 - i2 + 2 * G3;
        const y2 = y0 - j2 + 2 * G3;
        const z2 = z0 - k2 + 2 * G3;
        const x3 = x0 - 1 + 3 * G3;
        const y3 = y0 - 1 + 3 * G3;
        const z3 = z0 - 1 + 3 * G3;
        
        const ii = i & 255;
        const jj = j & 255;
        const kk = k & 255;
        
        let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
        if (t0 < 0) n0 = 0;
        else {
            const gi0 = permMod12[ii + perm[jj + perm[kk]]];
            t0 *= t0;
            n0 = t0 * t0 * (grad3[gi0][0] * x0 + grad3[gi0][1] * y0 + grad3[gi0][2] * z0);
        }
        
        let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
        if (t1 < 0) n1 = 0;
        else {
            const gi1 = permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]];
            t1 *= t1;
            n1 = t1 * t1 * (grad3[gi1][0] * x1 + grad3[gi1][1] * y1 + grad3[gi1][2] * z1);
        }
        
        let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
        if (t2 < 0) n2 = 0;
        else {
            const gi2 = permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]];
            t2 *= t2;
            n2 = t2 * t2 * (grad3[gi2][0] * x2 + grad3[gi2][1] * y2 + grad3[gi2][2] * z2);
        }
        
        let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
        if (t3 < 0) n3 = 0;
        else {
            const gi3 = permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]];
            t3 *= t3;
            n3 = t3 * t3 * (grad3[gi3][0] * x3 + grad3[gi3][1] * y3 + grad3[gi3][2] * z3);
        }
        
        return 32 * (n0 + n1 + n2 + n3);
    };
}

export class NoiseManager {
    constructor() {
        // Ініціалізація таблиці перестановок
        const { perm, permMod12 } = buildPermutationTable();
        
        // Ініціалізація 3D та 2D шуму
        this.noise3D = createNoise3DInternal(perm, permMod12);
        this.noise2D = createNoise2DInternal(perm, permMod12);
        
        // Масштабування шуму
        this.scale = 0.005;
        this.timeScale = 0.001;
    }
    
    /**
     * Отримати значення 3D шуму для позиції та часу
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} t - час
     * @returns {number} значення від -1 до 1
     */
    get3D(x, y, t) {
        return this.noise3D(x * this.scale, y * this.scale, t * this.timeScale);
    }
    
    /**
     * Отримати значення 2D шуму для позиції
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @returns {number} значення від -1 до 1
     */
    get2D(x, y) {
        return this.noise2D(x * this.scale, y * this.scale);
    }
    
    /**
     * Отримати мульти-октавний шум (fractal noise) для більшої деталізації
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} t - час
     * @param {number} octaves - кількість октав
     * @returns {number} значення від -1 до 1
     */
    getFractal3D(x, y, t, octaves = 4) {
        let value = 0;
        let amplitude = 1;
        let frequency = 1;
        let maxValue = 0;
        
        for (let i = 0; i < octaves; i++) {
            value += amplitude * this.noise3D(
                x * this.scale * frequency,
                y * this.scale * frequency,
                t * this.timeScale * frequency
            );
            maxValue += amplitude;
            amplitude *= 0.5;
            frequency *= 2;
        }
        
        return value / maxValue;
    }
    
    /**
     * Отримати значення шуму для конкретного гена з офсетом
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} t - час
     * @param {number} geneOffset - унікальний офсет для гена
     * @returns {number} значення від -1 до 1
     */
    getGeneNoise(x, y, t, geneOffset) {
        return this.noise3D(
            (x + geneOffset * 1000) * this.scale,
            (y + geneOffset * 1000) * this.scale,
            t * this.timeScale
        );
    }
    
    /**
     * Отримати напрямок руху на основі шуму
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} t - час
     * @returns {number} кут в радіанах
     */
    getMovementAngle(x, y, t) {
        const noiseVal = this.get3D(x, y, t);
        return noiseVal * Math.PI * 2;
    }
    
    /**
     * Отримати значення енергетичного поля для позиції
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} t - час
     * @returns {number} значення від 0 до 1 (0 = мало енергії, 1 = багато)
     */
    getEnergyField(x, y, t) {
        // Нормалізація від -1..1 до 0..1
        return (this.getFractal3D(x, y, t, 3) + 1) * 0.5;
    }
}
