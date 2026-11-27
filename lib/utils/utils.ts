import { randomBytes } from 'crypto';

let ridCounter = 0;

/** Unique per process: a counter prevents collisions, the random part avoids reuse across restarts. */
export function generateRid(): string {
  ridCounter = (ridCounter + 1) % Number.MAX_SAFE_INTEGER;
  return `${randomBytes(6).toString('hex')}${ridCounter.toString(36)}`;
}

/** Keys that would change an object's prototype when assigned. Server data never needs them. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function toCamelCase(str: string): string {
  return str.replace(/([-_][a-z])/g, (group) => group.toUpperCase().replace('-', '').replace('_', ''));
}

/**
 * Converts a string from camelCase to snake_case
 * @param {string} str - The string to convert
 * @returns {string} The converted snake_case string
 */
export function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '');
}

/**
 * 
 * @param {object} data - Data which contains the key which will be removed 
 * @param {Array<string>} keys - List of key which needs to be removed, It is optional.
 * @returns 
 */
export function removeCustomKeys(data: any, keys: string[] = []) {
  const keysToRemove = new Set([...keys, 'rid', '_type']);
  keysToRemove.forEach(key => delete data[key])
  return data;
}

export function convertKeysToCamelCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(v => convertKeysToCamelCase(v));
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      if (UNSAFE_KEYS.has(key)) return acc;
      const newKey = toCamelCase(key);
      acc[newKey] = convertKeysToCamelCase(obj[key]);
      return acc;
    }, {} as any);
  } else {
    return obj;
  }
}

/**
 * Recursively converts all object keys from camelCase to snake_case
 * @param {any} obj - The object whose keys need to be converted
 * @returns {any} A new object with all keys converted to snake_case
 */
export function convertKeysToSnakeCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(v => convertKeysToSnakeCase(v));
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      if (UNSAFE_KEYS.has(key)) return acc;
      const newKey = toSnakeCase(key);
      acc[newKey] = convertKeysToSnakeCase(obj[key]);
      return acc;
    }, {} as any);
  } else {
    return obj;
  }
}

type AsyncFunction<T> = (...args: any[]) => Promise<T>;
type SyncFunction<T> = (...args: any[]) => T;

export function catchFn<T>(fn: SyncFunction<T> | AsyncFunction<T>): (...args: any[]) => T | Promise<T> {
  return function (...args: any[]): T | Promise<T> {
    try {
      const result = fn(...args);
      if (result instanceof Promise) {
        return result.catch(error => {
          throw error;
        });
      } else {
        return result;
      }
    } catch (error) {
      throw error;
    }
  };
}
