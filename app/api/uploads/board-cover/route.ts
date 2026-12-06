import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { requireApiOwnedBoard } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { deleteCloudinaryImage, isCloudinaryConfigured, uploadBoardCover } from "@/lib/cloudinary";
import { isAllowedBoardImageType, isObjectId, MAX_BOARD_IMAGE_BYTES } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Image uploads are not configured. Add Cloudinary environment variables." },
        { status: 503 },
      );
    }

    const form = await request.formData();
    const boardId = form.get("boardId");
    const file = form.get("file");

    if (typeof boardId !== "string" || !isObjectId(boardId)) {
      return NextResponse.json({ error: "Invalid board id." }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select an image file to upload." }, { status: 400 });
    }
    if (!isAllowedBoardImageType(file.type)) {
      return NextResponse.json({ error: "Only JPG, PNG, and WebP images are allowed." }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_BOARD_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be between 1 byte and 5 MB." }, { status: 400 });
    }

    const authz = await requireApiOwnedBoard(request, boardId);
    if ("error" in authz) return authz.error;

    const bytes = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadBoardCover(bytes, boardId);

    const previous = authz.board.coverPublicId;
    await prisma.board.update({
      where: { id: boardId },
      data: { cover: uploaded.url, coverPublicId: uploaded.publicId },
    });

    if (previous && previous !== uploaded.publicId) {
      // Best effort cleanup; the new image is already saved.
      await deleteCloudinaryImage(previous).catch(() => undefined);
    }

    revalidatePath("/boards");
    revalidatePath(`/boards/${boardId}`);
    revalidatePath("/dashboard");

    return NextResponse.json({ ok: true, url: uploaded.url });
  } catch (error) {
    console.error("Board cover upload failed", error);
    return NextResponse.json({ error: "Could not upload the image." }, { status: 500 });
  }
}
