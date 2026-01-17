import { RequestContextService } from './request-context.service';

describe('RequestContextService', () => {
  let service: RequestContextService;

  beforeEach(() => {
    // Create a new instance for each test (simulating request-scoped behavior)
    service = new RequestContextService();
  });

  afterEach(() => {
    service.clear();
  });

  describe('get and set', () => {
    it('should store and retrieve a value', () => {
      service.set('key1', 'value1');
      expect(service.get('key1')).toBe('value1');
    });

    it('should return undefined for non-existent key', () => {
      expect(service.get('nonexistent')).toBeUndefined();
    });

    it('should store different types of values', () => {
      service.set('string', 'test');
      service.set('number', 42);
      service.set('object', { foo: 'bar' });
      service.set('array', [1, 2, 3]);

      expect(service.get('string')).toBe('test');
      expect(service.get('number')).toBe(42);
      expect(service.get('object')).toEqual({ foo: 'bar' });
      expect(service.get('array')).toEqual([1, 2, 3]);
    });
  });

  describe('has', () => {
    it('should return true for existing key', () => {
      service.set('key1', 'value1');
      expect(service.has('key1')).toBe(true);
    });

    it('should return false for non-existent key', () => {
      expect(service.has('nonexistent')).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete an existing key', () => {
      service.set('key1', 'value1');
      expect(service.has('key1')).toBe(true);

      const deleted = service.delete('key1');
      expect(deleted).toBe(true);
      expect(service.has('key1')).toBe(false);
    });

    it('should return false when deleting non-existent key', () => {
      const deleted = service.delete('nonexistent');
      expect(deleted).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all cached values', () => {
      service.set('key1', 'value1');
      service.set('key2', 'value2');
      service.set('key3', 'value3');

      expect(service.size()).toBe(3);

      service.clear();

      expect(service.size()).toBe(0);
      expect(service.has('key1')).toBe(false);
      expect(service.has('key2')).toBe(false);
      expect(service.has('key3')).toBe(false);
    });
  });

  describe('size', () => {
    it('should return 0 for empty cache', () => {
      expect(service.size()).toBe(0);
    });

    it('should return correct size', () => {
      service.set('key1', 'value1');
      expect(service.size()).toBe(1);

      service.set('key2', 'value2');
      expect(service.size()).toBe(2);

      service.delete('key1');
      expect(service.size()).toBe(1);
    });
  });

  describe('getOrSet', () => {
    it('should compute and cache value on first call', async () => {
      const factory = jest.fn().mockResolvedValue('computed-value');

      const result = await service.getOrSet('key1', factory);

      expect(result).toBe('computed-value');
      expect(factory).toHaveBeenCalledTimes(1);
      expect(service.has('key1')).toBe(true);
    });

    it('should return cached value on subsequent calls', async () => {
      const factory = jest.fn().mockResolvedValue('computed-value');

      // First call - computes value
      const result1 = await service.getOrSet('key1', factory);
      expect(result1).toBe('computed-value');
      expect(factory).toHaveBeenCalledTimes(1);

      // Second call - returns cached value
      const result2 = await service.getOrSet('key1', factory);
      expect(result2).toBe('computed-value');
      expect(factory).toHaveBeenCalledTimes(1); // Not called again
    });

    it('should handle async factory functions', async () => {
      const factory = jest.fn().mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return { data: 'async-result' };
      });

      const result = await service.getOrSet('async-key', factory);

      expect(result).toEqual({ data: 'async-result' });
      expect(factory).toHaveBeenCalledTimes(1);
    });

    it('should cache different values for different keys', async () => {
      const factory1 = jest.fn().mockResolvedValue('value1');
      const factory2 = jest.fn().mockResolvedValue('value2');

      const result1 = await service.getOrSet('key1', factory1);
      const result2 = await service.getOrSet('key2', factory2);

      expect(result1).toBe('value1');
      expect(result2).toBe('value2');
      expect(factory1).toHaveBeenCalledTimes(1);
      expect(factory2).toHaveBeenCalledTimes(1);
    });

    it('should handle factory function errors', async () => {
      const factory = jest.fn().mockRejectedValue(new Error('Factory failed'));

      await expect(service.getOrSet('error-key', factory)).rejects.toThrow(
        'Factory failed',
      );

      // Value should not be cached on error
      expect(service.has('error-key')).toBe(false);
    });
  });

  describe('getOrSetSync', () => {
    it('should compute and cache value synchronously', () => {
      const factory = jest.fn().mockReturnValue('sync-value');

      const result = service.getOrSetSync('key1', factory);

      expect(result).toBe('sync-value');
      expect(factory).toHaveBeenCalledTimes(1);
      expect(service.has('key1')).toBe(true);
    });

    it('should return cached value on subsequent calls', () => {
      const factory = jest.fn().mockReturnValue('sync-value');

      // First call
      const result1 = service.getOrSetSync('key1', factory);
      expect(result1).toBe('sync-value');
      expect(factory).toHaveBeenCalledTimes(1);

      // Second call
      const result2 = service.getOrSetSync('key1', factory);
      expect(result2).toBe('sync-value');
      expect(factory).toHaveBeenCalledTimes(1); // Not called again
    });
  });

  describe('memoize', () => {
    it('should create a memoized function', async () => {
      const mockFn = jest.fn().mockImplementation(async (id: number) => {
        return { id, name: `User ${id}` };
      });

      const memoized = service.memoize('user', mockFn);

      // First call with id=1
      const result1 = await memoized(1);
      expect(result1).toEqual({ id: 1, name: 'User 1' });
      expect(mockFn).toHaveBeenCalledTimes(1);

      // Second call with id=1 (should use cache)
      const result2 = await memoized(1);
      expect(result2).toEqual({ id: 1, name: 'User 1' });
      expect(mockFn).toHaveBeenCalledTimes(1); // Not called again

      // Call with different id=2
      const result3 = await memoized(2);
      expect(result3).toEqual({ id: 2, name: 'User 2' });
      expect(mockFn).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple arguments', async () => {
      const mockFn = jest
        .fn()
        .mockImplementation(async (a: number, b: string) => {
          return `${a}-${b}`;
        });

      const memoized = service.memoize('multi', mockFn);

      await memoized(1, 'foo');
      await memoized(1, 'foo'); // Cached
      await memoized(1, 'bar'); // Different args

      expect(mockFn).toHaveBeenCalledTimes(2);
    });

    it('should distinguish between different argument values', async () => {
      const mockFn = jest.fn().mockImplementation(async (id: number) => id * 2);

      const memoized = service.memoize('calc', mockFn);

      await memoized(1);
      await memoized(2);
      await memoized(1); // Should use cache

      expect(mockFn).toHaveBeenCalledTimes(2);
    });
  });

  describe('real-world scenarios', () => {
    it('should eliminate duplicate repository calls', async () => {
      // Simulate a repository findOne call
      let callCount = 0;
      const mockRepository = {
        findOne: jest.fn().mockImplementation(async ({ where }) => {
          callCount++;
          return { id: where.id, name: 'Test User' };
        }),
      };

      // Simulate multiple service calls in the same request
      const getUserById = async (id: number) => {
        return service.getOrSet(`user:${id}`, () =>
          mockRepository.findOne({ where: { id } }),
        );
      };

      // Call multiple times (simulating different parts of code loading same entity)
      const user1 = await getUserById(1);
      const user2 = await getUserById(1);
      const user3 = await getUserById(1);

      expect(user1).toEqual(user2);
      expect(user2).toEqual(user3);
      expect(mockRepository.findOne).toHaveBeenCalledTimes(1); // Only called once!
      expect(callCount).toBe(1);
    });

    it('should handle complex nested objects', async () => {
      const complexObject = {
        user: {
          id: 1,
          profile: {
            name: 'John',
            settings: { theme: 'dark' },
          },
        },
        permissions: ['read', 'write'],
      };

      const factory = jest.fn().mockResolvedValue(complexObject);

      const result1 = await service.getOrSet('complex', factory);
      const result2 = await service.getOrSet('complex', factory);

      expect(result1).toEqual(complexObject);
      expect(result2).toEqual(complexObject);
      expect(result1).toBe(result2); // Same reference
      expect(factory).toHaveBeenCalledTimes(1);
    });

    it('should support caching null and undefined', async () => {
      const nullFactory = jest.fn().mockResolvedValue(null);
      const undefinedFactory = jest.fn().mockResolvedValue(undefined);

      const nullResult1 = await service.getOrSet('null-key', nullFactory);
      const nullResult2 = await service.getOrSet('null-key', nullFactory);

      expect(nullResult1).toBeNull();
      expect(nullResult2).toBeNull();
      expect(nullFactory).toHaveBeenCalledTimes(1);

      const undefinedResult1 = await service.getOrSet(
        'undefined-key',
        undefinedFactory,
      );
      const undefinedResult2 = await service.getOrSet(
        'undefined-key',
        undefinedFactory,
      );

      expect(undefinedResult1).toBeUndefined();
      expect(undefinedResult2).toBeUndefined();
      expect(undefinedFactory).toHaveBeenCalledTimes(1);
    });
  });
});
