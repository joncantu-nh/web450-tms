const express = require('express');
const { Task } = require('../../models/task');
const { mongo } = require('../../utils/mongo');

const router = express.Router();

router.get('/', (req, res, next) => mongo(async () => {
  const tasks = await Task.find({}).sort({ taskId: 1 }).lean();
  res.json(tasks);
}, next));

module.exports = router;
