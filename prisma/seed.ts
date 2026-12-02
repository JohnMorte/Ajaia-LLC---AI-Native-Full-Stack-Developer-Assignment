import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const USERS = [
  { id: "user_alice", name: "Alice Johnson", email: "alice@ajaia.test" },
  { id: "user_bob", name: "Bob Smith", email: "bob@ajaia.test" },
  { id: "user_carol", name: "Carol Lee", email: "carol@ajaia.test" },
];

const welcome = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Ajaia Docs" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "This document is owned by " },
        { type: "text", marks: [{ type: "bold" }], text: "Alice" },
        { type: "text", text: " and shared with " },
        { type: "text", marks: [{ type: "italic" }], text: "Bob" },
        { type: "text", text: ". Sign in as Carol to see that she cannot open it." },
      ],
    },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Try it out" }] },
    {
      type: "bulletList",
      content: ["Format text with the toolbar", "Rename the document from the title", "Share it from the Share panel"].map(
        (t) => ({ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] }),
      ),
    },
  ],
};

async function main() {
  for (const u of USERS) {
    await prisma.user.upsert({ where: { id: u.id }, update: { name: u.name, email: u.email }, create: u });
  }

  const existing = await prisma.document.findFirst({ where: { ownerId: "user_alice", title: "Welcome to Ajaia Docs" } });
  if (!existing) {
    await prisma.document.create({
      data: {
        title: "Welcome to Ajaia Docs",
        content: welcome,
        ownerId: "user_alice",
        shares: { create: [{ userId: "user_bob" }] },
      },
    });
  }
  console.log("Seeded users:", USERS.map((u) => u.email).join(", "));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
