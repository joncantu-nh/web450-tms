const request = require('supertest');
const app = require('../../src/app');
const { Task } = require('../../src/models/task');
const { Project } = require('../../src/models/project');

jest.mock('../../src/utils/mongo', () => ({
  mongo: (operation, next) => operation().catch(next)
}));

describe('POST /api/tasks', () => {
  const body = { title: 'Design', status: 'Pending', priority: 'Medium', projectId: 1000 };
  afterEach(() => jest.restoreAllMocks());

  it('creates a task with a generated ID', async () => {
    jest.spyOn(Project, 'exists').mockResolvedValue({ _id: 'project' });
    jest.spyOn(Task, 'exists').mockResolvedValue(null);
    const save = jest.spyOn(Task.prototype, 'save').mockImplementation(async function () {
      this.taskId = 1000;
      expect(this.projectId).toBe(1000);
      expect(this.title).toBe('Design');
      return this;
    });
    await request(app).post('/api/tasks').send(body).expect(201, {
      message: 'Task created successfully', taskId: 1000
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it.each([
    { ...body, title: ' ' }, { ...body, status: 'Unknown' },
    { ...body, priority: 'Urgent' }, { ...body, projectId: undefined },
    { ...body, dueDate: '2026-02-30' }, { ...body, taskId: 1000 }
  ])('rejects invalid task data: %j', async invalid => {
    const exists = jest.spyOn(Project, 'exists');
    await request(app).post('/api/tasks').send(invalid).expect(400);
    expect(exists).not.toHaveBeenCalled();
  });

  it('rejects an unknown project', async () => {
    jest.spyOn(Project, 'exists').mockResolvedValue(null);
    const save = jest.spyOn(Task.prototype, 'save');
    const response = await request(app).post('/api/tasks').send(body).expect(404);
    expect(response.body.message).toBe('Project not found');
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a duplicate title', async () => {
    jest.spyOn(Project, 'exists').mockResolvedValue({ _id: 'project' });
    jest.spyOn(Task, 'exists').mockResolvedValue({ _id: 'task' });
    await request(app).post('/api/tasks').send(body).expect(409);
  });

  it('handles a concurrent duplicate title detected by MongoDB', async () => {
    jest.spyOn(Project, 'exists').mockResolvedValue({ _id: 'project' });
    jest.spyOn(Task, 'exists').mockResolvedValue(null);
    jest.spyOn(Task.prototype, 'save').mockRejectedValue({ code: 11000, keyPattern: { title: 1 } });
    await request(app).post('/api/tasks').send(body).expect(409);
  });

  it('reports a database failure', async () => {
    jest.spyOn(Project, 'exists').mockRejectedValue(new Error('Database error'));
    await request(app).post('/api/tasks').send(body).expect(500);
  });

  it('accepts browser preflight requests', async () => {
    await request(app).options('/api/tasks').expect(204);
  });
});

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
