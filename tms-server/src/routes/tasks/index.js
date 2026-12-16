const express = require('express');
const createError = require('http-errors');
const { Task } = require('../../models/task');
const { Project } = require('../../models/project');
const { mongo } = require('../../utils/mongo');
const { ajv, validateAddTask, validateUpdateTask } = require('../../schemas');

const router = express.Router();

router.options('/', (req, res) => res.sendStatus(204));

router.post('/', async (req, res, next) => {
  if (!validateAddTask(req.body)) {
    return next(createError(400, ajv.errorsText(validateAddTask.errors)));
  }

  const { title, description, status, priority, dueDate, projectId } = req.body;
  await mongo(async () => {
    if (!await Project.exists({ projectId })) {
      return next(createError(404, 'Project not found'));
    }
    const taskTitle = title.trim();
    if (await Task.exists({ title: taskTitle })) {
      return next(createError(409, 'A task with that title already exists'));
    }
    const task = new Task({ title: taskTitle, description, status, priority, dueDate, projectId });
    try {
      await task.save();
    } catch (error) {
      // The unique index also protects against concurrent requests with the same title.
      if (error.code === 11000 && error.keyPattern?.title) {
        return next(createError(409, 'A task with that title already exists'));
      }
      throw error;
    }
    res.status(201).json({ message: 'Task created successfully', taskId: task.taskId });
  }, next);
});

router.get('/', (req, res, next) => {
  const { taskTitle, taskDueDate } = req.query;
  const filter = {};
  if (taskTitle !== undefined) {
    if (typeof taskTitle !== 'string' || !taskTitle.trim()) {
      return next(createError(400, 'Enter a task title.'));
    }
    const literal = taskTitle.trim().replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
    filter.title = new RegExp(literal, 'i');
  }
  if (taskDueDate !== undefined) {
    if (typeof taskDueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(taskDueDate)) {
      return next(createError(400, 'Use YYYY-MM-DD for the due date.'));
    }
    const start = new Date(taskDueDate);
    if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== taskDueDate) {
      return next(createError(400, 'Enter a valid due date.'));
    }
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    filter.dueDate = { $gte: start, $lt: end };
  }
  return mongo(async () => {
    const tasks = await Task.find(filter).sort({ taskId: 1 }).lean();
    res.json(tasks);
  }, next);
});

router.options('/:id', (req, res) => {
  res.set('Access-Control-Allow-Methods', 'GET, PATCH, DELETE, OPTIONS').sendStatus(204);
});

router.param('id', (req, res, next, id) => {
  let filter;
  if (/^[0-9a-f]{24}$/i.test(id)) {
    filter = { _id: id };
  } else if (/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) >= 1000) {
    filter = { taskId: Number(id) };
  } else {
    return next(createError(400, 'Enter a valid task ID or MongoDB ObjectId.'));
  }

  req.taskFilter = filter;
  next();
});

router.get('/:id', (req, res, next) => {
  return mongo(async () => {
    const task = await Task.findOne(req.taskFilter).lean();
    if (!task) return next(createError(404, 'Task not found'));
    res.json(task);
  }, next);
});

router.patch('/:id', (req, res, next) => {
  if (!validateUpdateTask(req.body)) {
    return next(createError(400, ajv.errorsText(validateUpdateTask.errors)));
  }

  return mongo(async () => {
    const changes = { ...req.body };
    if (changes.title) changes.title = changes.title.trim();
    if (changes.projectId !== undefined && !await Project.exists({ projectId: changes.projectId })) {
      return next(createError(404, 'Project not found'));
    }

    const update = { $set: changes };
    if (changes.dueDate === null) {
      delete changes.dueDate;
      update.$unset = { dueDate: 1 };
    }
    try {
      const task = await Task.findOneAndUpdate(req.taskFilter, update, { runValidators: true });
      if (!task) return next(createError(404, 'Task not found'));
      res.json({ message: 'Task updated successfully', taskId: task.taskId });
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.title) {
        return next(createError(409, 'A task with that title already exists'));
      }
      throw error;
    }
  }, next);
});

router.delete('/:id', (req, res, next) => {
  return mongo(async () => {
    const task = await Task.findOneAndDelete(req.taskFilter);
    if (!task) return next(createError(404, 'Task not found'));
    res.json({ message: 'Task deleted successfully' });
  }, next);
});

module.exports = router;
