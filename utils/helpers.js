/**
 * Helper utilities
 */

export const Helpers = {
    cleanText(text) {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .trim();
    },

    tokenize(text) {
        return this.cleanText(text).split(/\s+/).filter(Boolean);
    },

    unique(arr) {
        return [...new Set(arr)];
    },

    getRandomElement(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }
};
