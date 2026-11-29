import type { TaskComment } from "@/types";

// Mock comments; new ones only live in React state on the task page
export const comments: TaskComment[] = [
  { id: "c1", taskId: "t3", author: "Bilal Ahmed", text: "Started on the email field. Should the password rules match the old site?", createdAt: "2026-11-24" },
  { id: "c2", taskId: "t3", author: "Hira Malik", text: "Use the new rules: at least 8 characters with one number.", createdAt: "2026-11-25" },
  { id: "c3", taskId: "t8", author: "Bilal Ahmed", text: "Reproduced on a Pixel 4a emulator. The fix is a scroll-into-view on focus.", createdAt: "2026-11-27" },
  { id: "c4", taskId: "t17", author: "Hira Malik", text: "I will use the CVSS score for the severity column.", createdAt: "2026-11-26" },
  { id: "c5", taskId: "t16", author: "Ayesha Khan", text: "Key login works. Waiting for the lab admin to confirm the new port.", createdAt: "2026-11-28" },
];

export const getCommentsForTask = (taskId: string) => comments.filter((c) => c.taskId === taskId);
