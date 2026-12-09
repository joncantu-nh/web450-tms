const express = require('express');
const createError = require('http-errors');
const { Task } = require('../../models/task');
const { Project } = require('../../models/project');
const { mongo } = require('../../utils/mongo');
const { ajv, validateAddTask } = require('../../schemas');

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

router.get('/', (req, res, next) => mongo(async () => {
  const tasks = await Task.find({}).sort({ taskId: 1 }).lean();
  res.json(tasks);
}, next));

router.get('/:id', (req, res, next) => {
  const { id } = req.params;
  let filter;
  if (/^[0-9a-f]{24}$/i.test(id)) {
    filter = { _id: id };
  } else if (/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) >= 1000) {
    filter = { taskId: Number(id) };
  } else {
    return next(createError(400, 'Enter a valid task ID or MongoDB ObjectId.'));
  }

  return mongo(async () => {
    const task = await Task.findOne(filter).lean();
    if (!task) return next(createError(404, 'Task not found'));
    res.json(task);
  }, next);
});

module.exports = router;
