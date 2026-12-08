const mongoose = require('mongoose');
const Task = require('../models/task.model');

const editableFields = new Set([
  'assignedTo',
  'status',
  'dueDate',
  'priority',
  'description',
]);

function getTaskId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    const error = new Error('Task ID must be a valid MongoDB ObjectId.');
    error.statusCode = 400;
    throw error;
  }

  return id;
}

function getTaskInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Request body must be a JSON object.');
    error.statusCode = 400;
    throw error;
  }

  const keys = Object.keys(body);
  const unsupportedFields = keys.filter((key) => !editableFields.has(key));

  if (unsupportedFields.length > 0) {
    const error = new Error(
      `Unsupported task field(s): ${unsupportedFields.join(', ')}.`,
    );
    error.statusCode = 400;
    throw error;
  }

  if (keys.length === 0) {
    const error = new Error('Request body must include at least one task field.');
    error.statusCode = 400;
    throw error;
  }

  if (!partial) {
    const requiredFields = ['assignedTo', 'dueDate', 'description'];
    const missingFields = requiredFields.filter(
      (field) => body[field] === undefined || body[field] === null,
    );

    if (missingFields.length > 0) {
      const error = new Error(
        `Missing required task field(s): ${missingFields.join(', ')}.`,
      );
      error.statusCode = 400;
      throw error;
    }
  }

  return body;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePositiveInteger(value, name, defaultValue, maximum) {
  if (value === undefined) {
    return defaultValue;
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    const error = new Error(
      `${name} must be an integer between 1 and ${maximum}.`,
    );
    error.statusCode = 400;
    throw error;
  }

  return parsed;
}

async function listTasks(req, res, next) {
  try {
    const page = parsePositiveInteger(req.query.page, 'page', 1, 1000000);
    const limit = parsePositiveInteger(req.query.limit, 'limit', 10, 100);
    const search = req.query.search;

    if (search !== undefined && typeof search !== 'string') {
      const error = new Error('search must be a string.');
      error.statusCode = 400;
      throw error;
    }

    const filter = {};
    if (search && search.trim()) {
      const expression = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { assignedTo: expression },
        { description: expression },
      ];
    }

    const [items, total] = await Promise.all([
      Task.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Task.countDocuments(filter),
    ]);

    res.status(200).json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getTask(req, res, next) {
  try {
    const task = await Task.findById(getTaskId(req.params.id)).lean();

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    return res.status(200).json({ item: task });
  } catch (error) {
    return next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const task = await Task.create(getTaskInput(req.body));
    return res.status(201).json({ item: task });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await Task.findByIdAndUpdate(
      getTaskId(req.params.id),
      getTaskInput(req.body, { partial: true }),
      {
        new: true,
        runValidators: true,
      },
    );

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    return res.status(200).json({ item: task });
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await Task.findByIdAndDelete(getTaskId(req.params.id));

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
};
