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

describe('GET /api/tasks/:id', () => {
  const task = {
    _id: '6aff9f336da5f7f275eb1d38', taskId: 1000, title: 'Design',
    description: 'Draft the layout', status: 'Pending', priority: 'High', projectId: 1000,
    dueDate: '2026-12-15T00:00:00.000Z', dateCreated: '2026-12-01T00:00:00.000Z',
    dateModified: '2026-12-02T00:00:00.000Z'
  };
  afterEach(() => jest.restoreAllMocks());

  it('returns full details for an existing Task ID', async () => {
    const find = jest.spyOn(Task, 'findOne').mockReturnValue({ lean: jest.fn().mockResolvedValue(task) });
    await request(app).get('/api/tasks/1000').expect(200, task);
    expect(find).toHaveBeenCalledWith({ taskId: 1000 });
  });

  it('rejects a malformed ID before querying', async () => {
    const find = jest.spyOn(Task, 'findOne');
    await request(app).get('/api/tasks/abc').expect(400);
    expect(find).not.toHaveBeenCalled();
  });

  it('returns 404 when no task matches the ID', async () => {
    jest.spyOn(Task, 'findOne').mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    const response = await request(app).get('/api/tasks/1001').expect(404);
    expect(response.body.message).toBe('Task not found');
  });

});

describe('PATCH /api/tasks/:id', () => {
  afterEach(() => jest.restoreAllMocks());

  it('updates only the requested fields and clears a removed due date', async () => {
    const update = jest.spyOn(Task, 'findOneAndUpdate').mockResolvedValue({ taskId: 1000 });
    await request(app).patch('/api/tasks/1000').send({ status: 'Completed', dueDate: null })
      .expect(200, { message: 'Task updated successfully', taskId: 1000 });
    expect(update).toHaveBeenCalledWith({ taskId: 1000 },
      { $set: { status: 'Completed' }, $unset: { dueDate: 1 } }, { runValidators: true });
  });

  it('rejects invalid edits before writing to the database', async () => {
    const update = jest.spyOn(Task, 'findOneAndUpdate').mockResolvedValue(null);
    for (const body of [{}, { title: ' ' }, { priority: 'Urgent' }, { status: 'Done' }, { taskId: 1001 }]) {
      await request(app).patch('/api/tasks/1000').send(body).expect(400);
    }
    expect(update).not.toHaveBeenCalled();
  });

  it('returns a conflict when another task has the same title', async () => {
    jest.spyOn(Task, 'findOneAndUpdate').mockRejectedValue({ code: 11000, keyPattern: { title: 1 } });
    await request(app).patch('/api/tasks/1000').send({ title: 'Design' }).expect(409);
  });
});

describe('GET /api/tasks search', () => {
  afterEach(() => jest.restoreAllMocks());

  function mockSearch(results) {
    return jest.spyOn(Task, 'find').mockReturnValue({
      sort: () => ({ lean: async () => results })
    });
  }

  it('matches title fragments literally and ignores case', async () => {
    const tasks = [{ taskId: 1000, title: 'Review v1.2' }];
    const find = mockSearch(tasks);
    await request(app).get('/api/tasks').query({ taskTitle: 'V1.2' }).expect(200, tasks);
    expect(find).toHaveBeenCalledWith({ title: /V1\.2/i });
  });

  it('combines title and UTC date filters and returns an empty list for no matches', async () => {
    const find = mockSearch([]);
    await request(app).get('/api/tasks').query({ taskTitle: 'Review', taskDueDate: '2026-12-31' }).expect(200, []);
    expect(find).toHaveBeenCalledWith({
      title: /Review/i,
      dueDate: { $gte: new Date('2026-12-31'), $lt: new Date('2027-01-01') }
    });
  });

  it('rejects an impossible due date before querying tasks', async () => {
    const find = mockSearch([]);
    await request(app).get('/api/tasks?taskDueDate=2026-02-30').expect(400);
    expect(find).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/tasks/:id', () => {
  afterEach(() => jest.restoreAllMocks());

  it('deletes only the requested task and supports browser preflight', async () => {
    const remove = jest.spyOn(Task, 'findOneAndDelete').mockResolvedValue({ taskId: 1000 });
    const preflight = await request(app).options('/api/tasks/1000').expect(204);
    expect(preflight.headers['access-control-allow-methods']).toBe('GET, PATCH, DELETE, OPTIONS');
    await request(app).delete('/api/tasks/1000').expect(200, {
      message: 'Task deleted successfully'
    });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith({ taskId: 1000 });
  });

  it('rejects an invalid task ID without deleting anything', async () => {
    const remove = jest.spyOn(Task, 'findOneAndDelete');
    await request(app).delete('/api/tasks/abc').expect(400);
    expect(remove).not.toHaveBeenCalled();
  });

  it('returns 404 if the requested task does not exist', async () => {
    jest.spyOn(Task, 'findOneAndDelete').mockResolvedValue(null);
    const response = await request(app).delete('/api/tasks/1001').expect(404);
    expect(response.body.message).toBe('Task not found');
  });
});
