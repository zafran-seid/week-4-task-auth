import Fastify, { FastifyRequest, FastifyReply } from "fastify";
import jwt from "@fastify/jwt";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const app = Fastify();
const prisma = new PrismaClient();


declare module "fastify" {
  interface FastifyRequest {
    user: {
      id: number;
    };
  }
}


app.register(jwt, {
  secret: process.env.JWT_SECRET!,
});


app.decorate("authenticate", async function (req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch {
    reply.code(401).send({ error: "Unauthorized" });
  }
});



app.post("/auth/register", async (req: FastifyRequest, reply: FastifyReply) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    return reply.code(400).send({ error: "Missing fields" });
  }

  const hash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: { email, passwordHash: hash },
    });

    return { id: user.id, email: user.email };

  } catch {
    return reply.code(400).send({ error: "User already exists" });
  }
});


app.post("/auth/login", async (req: FastifyRequest, reply: FastifyReply) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    return reply.code(400).send({ error: "Missing fields" });
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return reply.code(401).send({ error: "Invalid credentials" });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);

  if (!valid) {
    return reply.code(401).send({ error: "Invalid credentials" });
  }

  const token = app.jwt.sign({ id: user.id });

  return { token };
});



app.addHook("onRequest", async (req: FastifyRequest, reply: FastifyReply) => {
  if (req.url.startsWith("/tasks")) {
    await app.authenticate(req, reply);
  }
});


app.post("/tasks", async (req: FastifyRequest, reply: FastifyReply) => {
  const user = req.user;
  const { title } = req.body as { title?: string };

  if (!title) {
    return reply.code(400).send({ error: "Title is required" });
  }

  const task = await prisma.task.create({
    data: {
      title,
      userId: user.id,
    },
  });

  return task;
});


app.get("/tasks", async (req: FastifyRequest) => {
  const user = req.user;

  return prisma.task.findMany({
    where: { userId: user.id },
  });
});


app.get("/tasks/:id", async (req: FastifyRequest, reply: FastifyReply) => {
  const user = req.user;
  const { id } = req.params as { id: string };

  const task = await prisma.task.findFirst({
    where: {
      id: Number(id),
      userId: user.id,
    },
  });

  if (!task) {
    return reply.code(404).send({ error: "Task not found" });
  }

  return task;
});


app.put("/tasks/:id", async (req: FastifyRequest, reply: FastifyReply) => {
  const user = req.user;
  const { id } = req.params as { id: string };
  const { title, completed } = req.body as {
    title?: string;
    completed?: boolean;
  };

  const existing = await prisma.task.findFirst({
    where: { id: Number(id), userId: user.id },
  });

  if (!existing) {
    return reply.code(404).send({ error: "Task not found" });
  }

  const updated = await prisma.task.update({
    where: { id: existing.id },
    data: { title, completed },
  });

  return updated;
});


app.delete("/tasks/:id", async (req: FastifyRequest, reply: FastifyReply) => {
  const user = req.user;
  const { id } = req.params as { id: string };

  const existing = await prisma.task.findFirst({
    where: { id: Number(id), userId: user.id },
  });

  if (!existing) {
    return reply.code(404).send({ error: "Task not found" });
  }

  await prisma.task.delete({
    where: { id: existing.id },
  });

  return { message: "Task deleted" };
});


// START SERVER
app.listen({ port: 3000 }, () => {
  console.log("Server running on http://localhost:3000");
});
