import { PrismaClient, Priority, Role, Status } from "@prisma/client";

import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

type SeedRole = "USER" | "ADMIN";

async function createUser(
  name: string,
  email: string,
  role: SeedRole,
  password: string,
) {
  const user = await prisma.user.create({
    data: {
      name,
      email,
      role: role === "ADMIN" ? Role.ADMIN : Role.USER,
      emailVerified: true,
    },
  });

  // Better Auth keeps credential passwords on the linked Account row.
  await prisma.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(password),
    },
  });

  return user;
}

async function main() {
  // Clean in dependency order so the seed can be re-run safely.
  await prisma.favorite.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.board.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  const admin = await createUser(
    "Azlan Admin",
    "admin@test.com",
    "ADMIN",
    "Admin@123",
  );
  const user = await createUser(
    "Talha User",
    "user@test.com",
    "USER",
    "User@123",
  );
  const secondUser = await createUser(
    "Mudassir Demo",
    "demo@test.com",
    "USER",
    "Demo@123",
  );

  const website = await prisma.board.create({
    data: {
      name: "Website Redesign",
      description:
        "Refresh the university club site: new layout, faster pages and a clearer sign-up flow.",
      category: "Design",
      cover: "/covers/b1.svg",
      ownerId: user.id,
    },
  });

  const mobile = await prisma.board.create({
    data: {
      name: "Mobile App Launch",
      description:
        "Everything between a working prototype and the first store release.",
      category: "Product",
      cover: "/covers/b2.svg",
      ownerId: user.id,
    },
  });

  const exam = await prisma.board.create({
    data: {
      name: "Exam Prep",
      description:
        "Revision plan for the December finals, one topic per card.",
      category: "Study",
      cover: "/covers/b3.svg",
      ownerId: user.id,
    },
  });

  const marketing = await prisma.board.create({
    data: {
      name: "Marketing Q1",
      description: "Campaigns, content and events planned for the first quarter.",
      category: "Marketing",
      cover: "/covers/b4.svg",
      ownerId: admin.id,
    },
  });

  const security = await prisma.board.create({
    data: {
      name: "Security Lab",
      description:
        "Lab exercises on scanning, hardening and reporting for the cyber security course.",
      category: "Security",
      cover: "/covers/b5.svg",
      ownerId: admin.id,
    },
  });

  const capstone = await prisma.board.create({
    data: {
      name: "Capstone Project",
      description:
        "Final year project milestones, supervisor meetings and report chapters.",
      category: "Study",
      cover: "/covers/b6.svg",
      ownerId: secondUser.id,
    },
  });

  const taskSeed = [
    {
      board: website,
      title: "Audit current navigation",
      description:
        "List every page on the old site and mark which ones get visitors. Flag dead links.",
      status: Status.DONE,
      priority: Priority.MEDIUM,
      assignee: "Talha User",
      dueDate: "2026-12-01",
      tags: ["research"],
    },
    {
      board: website,
      title: "Design new home page",
      description:
        "Create the home page layout in Figma for desktop and mobile widths.",
      status: Status.IN_PROGRESS,
      priority: Priority.HIGH,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-07",
      tags: ["design", "figma"],
    },
    {
      board: website,
      title: "Build sign-up form",
      description:
        "Controlled form with inline validation and a clear success message.",
      status: Status.TODO,
      priority: Priority.HIGH,
      assignee: "Talha User",
      dueDate: "2026-12-06",
      tags: ["frontend"],
    },
    {
      board: website,
      title: "Compress hero images",
      description: "Convert hero images to WebP and keep each under 150 KB.",
      status: Status.REVIEW,
      priority: Priority.LOW,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-09",
      tags: ["performance"],
    },
    {
      board: mobile,
      title: "Finalise onboarding screens",
      description: "Three screens maximum. Test them with five students.",
      status: Status.IN_PROGRESS,
      priority: Priority.HIGH,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-08",
      tags: ["design", "ux"],
    },
    {
      board: mobile,
      title: "Set up crash reporting",
      description:
        "Add crash reporting to the beta build and send a test crash.",
      status: Status.TODO,
      priority: Priority.MEDIUM,
      assignee: "Talha User",
      dueDate: "2026-12-12",
      tags: ["engineering"],
    },
    {
      board: mobile,
      title: "Write store description",
      description:
        "Short and long descriptions plus five screenshots with captions.",
      status: Status.TODO,
      priority: Priority.LOW,
      assignee: "Talha User",
      dueDate: "2026-12-15",
      tags: ["content"],
    },
    {
      board: mobile,
      title: "Fix login bug on Android 12",
      description:
        "Keyboard hides the password field on small screens. Reproduce and fix.",
      status: Status.REVIEW,
      priority: Priority.HIGH,
      assignee: "Azlan Admin",
      dueDate: "2026-12-04",
      tags: ["bug"],
    },
    {
      board: exam,
      title: "Revise Web Programming notes",
      description:
        "Routing, Server vs Client Components and forms. Redo last year's past paper.",
      status: Status.IN_PROGRESS,
      priority: Priority.HIGH,
      assignee: "Talha User",
      dueDate: "2026-12-10",
      tags: ["revision"],
    },
    {
      board: exam,
      title: "Practice networking numericals",
      description: "Subnetting and routing tables, twenty problems.",
      status: Status.TODO,
      priority: Priority.MEDIUM,
      assignee: "Talha User",
      dueDate: "2026-12-11",
      tags: ["revision"],
    },
    {
      board: exam,
      title: "Make cryptography cheat sheet",
      description:
        "One page: symmetric vs asymmetric, hashing, common attacks.",
      status: Status.DONE,
      priority: Priority.LOW,
      assignee: "Talha User",
      dueDate: "2026-11-28",
      tags: ["notes"],
    },
    {
      board: marketing,
      title: "Plan launch week posts",
      description: "Seven posts, one per day, with draft captions and dates.",
      status: Status.IN_PROGRESS,
      priority: Priority.MEDIUM,
      assignee: "Azlan Admin",
      dueDate: "2026-12-14",
      tags: ["social"],
    },
    {
      board: marketing,
      title: "Book campus stall",
      description:
        "Confirm the date and table size with the student affairs office.",
      status: Status.TODO,
      priority: Priority.LOW,
      assignee: "Azlan Admin",
      dueDate: "2026-12-18",
      tags: ["events"],
    },
    {
      board: marketing,
      title: "Review sponsor email draft",
      description:
        "Check tone, add the pricing table and send to the faculty advisor.",
      status: Status.REVIEW,
      priority: Priority.MEDIUM,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-04",
      tags: ["email"],
    },
    {
      board: security,
      title: "Run port scan on lab network",
      description:
        "Use the approved lab VM only. Save the scan output for the report.",
      status: Status.DONE,
      priority: Priority.MEDIUM,
      assignee: "Azlan Admin",
      dueDate: "2026-11-30",
      tags: ["scanning"],
    },
    {
      board: security,
      title: "Harden SSH configuration",
      description:
        "Disable password login, change the default port and test key access.",
      status: Status.IN_PROGRESS,
      priority: Priority.HIGH,
      assignee: "Azlan Admin",
      dueDate: "2026-12-06",
      tags: ["hardening"],
    },
    {
      board: security,
      title: "Write vulnerability report",
      description:
        "Findings table with severity, evidence and a recommended fix for each.",
      status: Status.TODO,
      priority: Priority.HIGH,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-13",
      tags: ["report"],
    },
    {
      board: security,
      title: "Capture traffic with Wireshark",
      description:
        "Record a login session and explain what is visible in plain text.",
      status: Status.REVIEW,
      priority: Priority.LOW,
      assignee: "Talha User",
      dueDate: "2026-12-11",
      tags: ["analysis"],
    },
    {
      board: capstone,
      title: "Submit proposal to supervisor",
      description: "Two pages: problem, approach and a week-by-week plan.",
      status: Status.DONE,
      priority: Priority.HIGH,
      assignee: "Mudassir Demo",
      dueDate: "2026-11-25",
      tags: ["milestone"],
    },
    {
      board: capstone,
      title: "Draft literature review",
      description: "Summarise ten papers and group them by approach.",
      status: Status.IN_PROGRESS,
      priority: Priority.MEDIUM,
      assignee: "Mudassir Demo",
      dueDate: "2026-12-20",
      tags: ["writing"],
    },
  ];

  const tasks = [] as { id: string; boardId: string }[];

  for (const item of taskSeed) {
    const board = item.board;
    const task = await prisma.task.create({
      data: {
        title: item.title,
        description: item.description,
        status: item.status,
        priority: item.priority,
        assignee: item.assignee,
        dueDate: new Date(`${item.dueDate}T12:00:00.000Z`),
        tags: item.tags,
        boardId: board.id,
        createdById: board.ownerId,
      },
    });
    tasks.push(task);
  }

  const comments = [
    {
      content: "Home page layout is ready for review.",
      taskId: tasks[1].id,
      authorId: user.id,
    },
    {
      content: "Sign-up validation copied from the A3 form.",
      taskId: tasks[2].id,
      authorId: admin.id,
    },
    {
      content: "Crash reporting SDK added to the beta branch.",
      taskId: tasks[5].id,
      authorId: user.id,
    },
    {
      content: "Report outline shared with the lab group.",
      taskId: tasks[16].id,
      authorId: admin.id,
    },
  ];

  for (const comment of comments) {
    await prisma.comment.create({ data: comment });
  }

  const favorites = [
    // USER favourites two ADMIN boards.
    { userId: user.id, boardId: marketing.id },
    { userId: user.id, boardId: security.id },
    // ADMIN favourites one USER board and the other USER's capstone board.
    { userId: admin.id, boardId: website.id },
    { userId: admin.id, boardId: capstone.id },
    // Second user favourites a USER board.
    { userId: secondUser.id, boardId: website.id },
  ];

  for (const favorite of favorites) {
    await prisma.favorite.create({ data: favorite });
  }

  console.log("Seed complete.");
  console.log("  ADMIN  admin@test.com / Admin@123");
  console.log("  USER   user@test.com  / User@123");
  console.log("  USER   demo@test.com  / Demo@123");
  console.log(
    `  ${6} boards, ${tasks.length} tasks, 4 comments, 5 favourites`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
