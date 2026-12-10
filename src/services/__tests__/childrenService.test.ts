import type { Child } from '@/types';
import { api } from '../apiClient';
import { fetchAllChildren } from '../childrenService';

jest.mock('../apiClient', () => ({
  API_BASE_URL: 'http://api.test',
  api: {
    get: jest.fn(),
    postForm: jest.fn(),
  },
}));

jest.mock('../iconFonts', () => ({
  installWebIconFonts: jest.fn(),
}));

const mockedGet = api.get as jest.Mock;

function buildChild(index: number): Child {
  return {
    id: `child-${index}`,
    parent_id: 'parent-1',
    name: `Niño ${index}`,
    birth_date: '2019-01-01',
    gender: 'male',
    is_active: true,
    consent_given: true,
    consent_date: '2024-01-01T00:00:00Z',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  };
}

function pageResponse(children: Child[], total: number, skip: number, limit: number) {
  return {
    data: { children, total, skip, limit },
    error: null,
    status: 200,
  };
}

describe('fetchAllChildren', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requests every page instead of keeping only the default ten rows', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => buildChild(index + 1));
    const secondPage = Array.from({ length: 12 }, (_, index) => buildChild(index + 101));
    mockedGet
      .mockResolvedValueOnce(pageResponse(firstPage, 112, 0, 100))
      .mockResolvedValueOnce(pageResponse(secondPage, 112, 100, 100));

    const result = await fetchAllChildren();

    expect(result.error).toBeNull();
    expect(result.total).toBe(112);
    expect(result.children).toHaveLength(112);
    expect(mockedGet).toHaveBeenCalledTimes(2);
    expect(mockedGet).toHaveBeenNthCalledWith(1, '/api/v1/children?skip=0&limit=100');
    expect(mockedGet).toHaveBeenNthCalledWith(2, '/api/v1/children?skip=100&limit=100');
  });

  it('returns an error when the first page cannot be loaded', async () => {
    mockedGet.mockResolvedValueOnce({
      data: null,
      error: 'Error de red',
      status: 500,
    });

    const result = await fetchAllChildren();

    expect(result.children).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.error).toBe('Error de red');
  });
});
