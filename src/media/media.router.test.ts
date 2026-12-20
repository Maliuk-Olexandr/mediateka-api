import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media with sort", () => {
  async function add(title: string, status: string, rating?: number) {
    await agent.post("/media").send({ title, type: "book", status, rating });
  }

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  beforeEach(async () => {
    // Created in this order, so "Planned" is the newest.
    await add("Three", "completed", 3);
    await add("Five", "completed", 5);
    await add("Unrated", "completed");
    await add("Three again", "completed", 3);
    await add("Planned", "planned");
  });

  it("puts the highest rating first with rating_desc", async () => {
    const res = await agent.get("/media?sort=rating_desc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Five",
      "Three again",
      "Three",
      "Planned",
      "Unrated",
    ]);
  });

  it("puts the lowest rating first with rating_asc", async () => {
    const res = await agent.get("/media?sort=rating_asc");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Three again",
      "Three",
      "Five",
      "Planned",
      "Unrated",
    ]);
  });

  it("puts an item that left completed with the unrated items", async () => {
    const five = await prisma.mediaItem.findFirstOrThrow({
      where: { title: "Five" },
    });
    await agent.patch(`/media/${five.id}`).send({ status: "in_progress" });

    const res = await agent.get("/media?sort=rating_desc");

    expect(titles(res)).toEqual([
      "Three again",
      "Three",
      "Planned",
      "Unrated",
      "Five",
    ]);
  });

  it("keeps the newest first order without sort", async () => {
    const res = await agent.get("/media");

    expect(titles(res)).toEqual([
      "Planned",
      "Three again",
      "Unrated",
      "Five",
      "Three",
    ]);
  });

  it("sorts only the items with the requested status", async () => {
    const res = await agent.get("/media?sort=rating_asc&status=completed");

    expect(titles(res)).toEqual(["Three again", "Three", "Five", "Unrated"]);
    expect(res.body).toMatchObject({ totalItems: 4 });
  });

  it("returns pages in rating order with the same totals", async () => {
    const first = await agent.get("/media?sort=rating_desc&perPage=2");
    const second = await agent.get("/media?sort=rating_desc&perPage=2&page=2");
    const third = await agent.get("/media?sort=rating_desc&perPage=2&page=3");

    expect(titles(first)).toEqual(["Five", "Three again"]);
    expect(titles(second)).toEqual(["Three", "Planned"]);
    expect(titles(third)).toEqual(["Unrated"]);
    expect(first.body).toMatchObject({ totalItems: 5, totalPages: 3 });
  });

  it.each(["rating", "title_asc", ""])(
    "rejects the sort value %j",
    async (value) => {
      const res = await agent.get(`/media?sort=${value}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    },
  );

  it.each([
    "sort=rating_asc&sort=rating_desc",
    "sort=rating_asc&sort=rating_asc",
  ])("rejects a repeated sort: %s", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });
});

describe("GET /media with type", () => {
  async function add(
    title: string,
    type: string,
    status = "planned",
    rating?: number,
  ) {
    await agent.post("/media").send({ title, type, status, rating });
  }

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  beforeEach(async () => {
    // Created in this order, so "Hades" is the newest.
    await add("Dune", "book", "completed", 4);
    await add("Alien", "movie", "completed", 5);
    await add("Emma", "book", "completed", 2);
    await add("Solaris", "book", "planned");
    await add("Hades", "game", "in_progress");
  });

  it("returns only items of the requested type", async () => {
    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Solaris", "Emma", "Dune"]);
    expect(res.body).toMatchObject({ totalItems: 3, totalPages: 1 });
  });

  it("returns all items without type", async () => {
    const res = await agent.get("/media");

    expect(titles(res)).toEqual(["Hades", "Solaris", "Emma", "Alien", "Dune"]);
  });

  it("returns only items with both the type and the status", async () => {
    const res = await agent.get("/media?type=book&status=completed");

    expect(titles(res)).toEqual(["Emma", "Dune"]);
    expect(res.body).toMatchObject({ totalItems: 2 });
  });

  it("returns only items of the type in rating order", async () => {
    const res = await agent.get("/media?type=book&sort=rating_desc");

    expect(titles(res)).toEqual(["Dune", "Emma", "Solaris"]);
  });

  it("returns pages and totals of only the type", async () => {
    const first = await agent.get("/media?type=book&perPage=2");
    const second = await agent.get("/media?type=book&perPage=2&page=2");

    expect(titles(first)).toEqual(["Solaris", "Emma"]);
    expect(titles(second)).toEqual(["Dune"]);
    expect(first.body).toMatchObject({ totalItems: 3, totalPages: 2 });
  });

  it("returns an empty list when no item has the type", async () => {
    const res = await agent.get("/media?type=series");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it.each(["film", "Movie", ""])("rejects the type value %j", async (value) => {
    const res = await agent.get(`/media?type=${value}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it.each(["type=book&type=movie", "type=book&type=book"])(
    "rejects a repeated type: %s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    },
  );

  it("never returns another user's items of the type", async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Ubik", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["Solaris", "Emma", "Dune"]);
    expect(res.body).toMatchObject({ totalItems: 3 });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
