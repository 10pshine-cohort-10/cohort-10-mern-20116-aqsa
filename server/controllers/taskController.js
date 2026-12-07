const Task = require("../models/task");

// POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const { title, description, status } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Title is required");
    }

    const task = await Task.create({
      userId: req.userId,
      title: title.trim(),
      description: description ? description.trim() : "",
      ...(status ? { status } : {}),
    });

    return res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks
const getTasks = async (req, res, next) => {
  try {
    const filter = { userId: req.userId };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ count: tasks.length, tasks });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    if (task.userId.toString() !== req.userId) {
      res.status(403);
      throw new Error("Not authorized to access this task");
    }

    return res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    if (task.userId.toString() !== req.userId) {
      res.status(403);
      throw new Error("Not authorized to update this task");
    }

    if (req.body.title !== undefined) {
      if (!String(req.body.title).trim()) {
        res.status(400);
        throw new Error("Title cannot be empty");
      }
      task.title = String(req.body.title).trim();
    }

    if (req.body.description !== undefined) {
      task.description = String(req.body.description).trim();
    }

    if (req.body.status !== undefined) {
      task.status = req.body.status;
    }

    const updatedTask = await task.save();
    return res.status(200).json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    if (task.userId.toString() !== req.userId) {
      res.status(403);
      throw new Error("Not authorized to delete this task");
    }

    await task.deleteOne();
    return res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};