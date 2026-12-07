const request = require("supertest");
const mongoose = require("mongoose");

const OWNER_ID = "507f1f77bcf86cd799439011";
const OTHER_USER_ID = "507f1f77bcf86cd799439022";
const TASK_ID = "507f1f77bcf86cd799439099";

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.userId = OWNER_ID;
    next();
  },
}));

const app = require("../index");
const Task = require("../models/task");

describe("Tasks API CRUD", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test("POST /api/tasks creates a task for the authenticated user", async () => {
    const fakeTask = {
      _id: TASK_ID,
      userId: OWNER_ID,
      title: "Finish CRUD tests",
      description: "Write Jest + Supertest cases",
      status: "pending",
    };

    jest.spyOn(Task, "create").mockResolvedValue(fakeTask);

    const res = await request(app).post("/api/tasks").send({
      title: "Finish CRUD tests",
      description: "Write Jest + Supertest cases",
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.task.title).toBe("Finish CRUD tests");
    expect(res.body.task.userId).toBe(OWNER_ID);
  });

  test("POST /api/tasks returns 400 when title is missing", async () => {
    const res = await request(app).post("/api/tasks").send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/title is required/i);
  });

  test("GET /api/tasks returns tasks for the authenticated user", async () => {
    const mockTasks = [
      {
        _id: TASK_ID,
        userId: OWNER_ID,
        title: "Sample Task",
        status: "pending",
      },
    ];

    const sortMock = jest.fn().mockResolvedValue(mockTasks);
    jest.spyOn(Task, "find").mockReturnValue({ sort: sortMock });

    const res = await request(app).get("/api/tasks");

    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.tasks[0].title).toBe("Sample Task");
  });

  test("GET /api/tasks/:id returns a task owned by the user", async () => {
    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OWNER_ID,
      title: "My Task",
      status: "pending",
    });

    const res = await request(app).get(`/api/tasks/${TASK_ID}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.task.title).toBe("My Task");
  });

  test("GET /api/tasks/:id returns 404 when task does not exist", async () => {
    jest.spyOn(Task, "findById").mockResolvedValue(null);

    const res = await request(app).get(`/api/tasks/${TASK_ID}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toMatch(/task not found/i);
  });

  test("GET /api/tasks/:id returns 403 when task belongs to another user", async () => {
    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OTHER_USER_ID,
      title: "Other user task",
    });

    const res = await request(app).get(`/api/tasks/${TASK_ID}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/not authorized/i);
  });

  test("PUT /api/tasks/:id updates a task owned by the user", async () => {
    const saveMock = jest.fn().mockResolvedValue({
      _id: TASK_ID,
      userId: OWNER_ID,
      title: "Updated Task",
      description: "Updated details",
      status: "completed",
    });

    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OWNER_ID,
      title: "Old Task",
      description: "",
      status: "pending",
      save: saveMock,
    });

    const res = await request(app).put(`/api/tasks/${TASK_ID}`).send({
      title: "Updated Task",
      description: "Updated details",
      status: "completed",
    });

    expect(res.statusCode).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(res.body.task.title).toBe("Updated Task");
    expect(res.body.task.status).toBe("completed");
  });

  test("PUT /api/tasks/:id returns 403 when task belongs to another user", async () => {
    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OTHER_USER_ID,
      title: "Other user task",
    });

    const res = await request(app)
      .put(`/api/tasks/${TASK_ID}`)
      .send({ title: "Hacked title" });

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/not authorized/i);
  });

  test("DELETE /api/tasks/:id deletes a task owned by the user", async () => {
    const deleteOneMock = jest.fn().mockResolvedValue({});

    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OWNER_ID,
      title: "Task to delete",
      deleteOne: deleteOneMock,
    });

    const res = await request(app).delete(`/api/tasks/${TASK_ID}`);

    expect(res.statusCode).toBe(200);
    expect(deleteOneMock).toHaveBeenCalledTimes(1);
    expect(res.body.message).toMatch(/deleted successfully/i);
  });

  test("DELETE /api/tasks/:id returns 403 when task belongs to another user", async () => {
    jest.spyOn(Task, "findById").mockResolvedValue({
      _id: TASK_ID,
      userId: OTHER_USER_ID,
      title: "Other user task",
    });

    const res = await request(app).delete(`/api/tasks/${TASK_ID}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/not authorized/i);
  });
});