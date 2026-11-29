const request = require('supertest');
const app = require('../../src/app');
const { Task } = require('../../src/models/task');

jest.mock('../../src/utils/mongo', () => ({
  mongo: (operation, next) => operation().catch(next)
}));

describe('GET /api/tasks', () => {
  afterEach(() => jest.restoreAllMocks());

  function mockQuery(result) {
    const lean = jest.fn(result);
    const sort = jest.fn().mockReturnValue({ lean });
    return jest.spyOn(Task, 'find').mockReturnValue({ sort });
  }

  it('returns every task with its list fields and project ID', async () => {
    const tasks = [
      { taskId: 1000, title: 'Design', status: 'Pending', priority: 'High', dueDate: '2026-12-01', projectId: 1000 },
      { taskId: 1001, title: 'Review', status: 'Completed', priority: 'Low', projectId: 1001 }
    ];
    const find = mockQuery(() => Promise.resolve(tasks));
    await request(app).get('/api/tasks').expect(200, tasks);
    expect(find).toHaveBeenCalledWith({});
  });

  it('returns an empty array when there are no tasks', async () => {
    mockQuery(() => Promise.resolve([]));
    await request(app).get('/api/tasks').expect(200, []);
  });

  it('reports database failure as a server error', async () => {
    mockQuery(() => Promise.reject(new Error('Query failed')));
    const response = await request(app).get('/api/tasks').expect(500);
    expect(response.body.type).toBe('error');
  });
});
