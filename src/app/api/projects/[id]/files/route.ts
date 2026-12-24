import { operationFailure } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { canAccessProjectAsStaff } from "@/lib/security/rbac";
import { MAX_PROJECT_FILE_BYTES, MAX_PROJECT_MULTIPART_BYTES, PROJECT_FILE_LIMIT_LABEL } from "@/lib/security/upload-limits";
import { validateUploadedFileHeader } from "@/lib/security/rate-limit";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const RegisterFileSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(3).max(100),
  sizeBytes: z.number().int().min(1).max(MAX_PROJECT_FILE_BYTES),
  visibility: z.enum(["shared_with_client", "internal_only"]).default("shared_with_client"),
  headerBase64: z.string().optional(),
});


async function readLimitedBlob(request: Request, maxBytes: number): Promise<Blob | null> {
  const reader = request.body?.getReader();
  if (!reader) return new Blob();
  const chunks: BlobPart[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value as unknown as BlobPart);
    }
    return new Blob(chunks);
  } finally {
    reader.releaseLock();
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: projectId } = await context.params;
  const fileId = new URL(request.url).searchParams.get("fileId");
  if (!fileId) return NextResponse.json({ error: "fileId is required" }, { status: 400 });

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data: file } = await supabase
      .from("project_files")
      .select("id, storage_path, file_name, mime_type, visibility, upload_status, deleted_at")
      .eq("id", fileId)
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!file || file.upload_status !== "verified") {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    const isAgencyUser = session.roles.some((role) => ["super_admin", "admin", "staff"].includes(role));
    if (file.visibility === "internal_only" && !isAgencyUser) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { data, error } = await supabase.storage
      .from("project-files")
      .createSignedUrl(file.storage_path, 60, { download: file.file_name });
    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: "Could not create download URL" }, { status: 400 });
    }
    const response = NextResponse.redirect(data.signedUrl);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  }

  const store = getLocalStore();
  const project = store.projects.find((p) => p.id === projectId);
  const file = store.projectFiles.find((p) => p.id === fileId && p.projectId === projectId);
  if (!project || !file) return NextResponse.json({ error: "File not found" }, { status: 404 });

  const memberIds = store.projectMembers
    .filter((pm) => pm.projectId === project.id)
    .map((pm) => pm.userId);
  const isStaffAllowed = canAccessProjectAsStaff(
    session.user.id,
    session.roles,
    project.managerId,
    memberIds
  );
  const isClientOwnerOrManager = session.businessMemberships.some(
    (bm) => bm.businessId === project.businessId && bm.memberRole !== "viewer"
  );
  if (!isStaffAllowed && !isClientOwnerOrManager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (file.uploadStatus !== "verified") {
    return NextResponse.json({ error: "File is not available for download" }, { status: 404 });
  }
  const isAgencyUser = session.roles.some((role) => ["super_admin", "admin", "staff"].includes(role));
  if (file.visibility === "internal_only" && !isAgencyUser) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const bytes = await readFile(file.storagePath);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": `attachment; filename="${file.fileName.replace(/["\\]/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Stored file is unavailable" }, { status: 404 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: projectId } = await context.params;
  let parsedInput: unknown;
  let uploadedFile: File | null = null;
  const contentType = request.headers.get("content-type") ?? "";

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_PROJECT_MULTIPART_BYTES) {
    return NextResponse.json({ error: `File upload exceeds the ${PROJECT_FILE_LIMIT_LABEL} limit.` }, { status: 413 });
  }

  if (contentType.toLowerCase().startsWith("multipart/form-data")) {
    let form: FormData;
    try {
      const boundedBody = await readLimitedBlob(request, MAX_PROJECT_MULTIPART_BYTES);
      if (!boundedBody) {
        return NextResponse.json({ error: `File upload exceeds the ${PROJECT_FILE_LIMIT_LABEL} limit.` }, { status: 413 });
      }
      form = await new Response(boundedBody, {
        headers: { "Content-Type": contentType },
      }).formData();
    } catch {
      return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
    }
    const fileValue = form.get("file");
    uploadedFile = typeof File !== "undefined" && fileValue instanceof File ? fileValue : null;
    parsedInput = {
      fileName: uploadedFile?.name,
      mimeType: uploadedFile?.type,
      sizeBytes: uploadedFile?.size,
      visibility: form.get("visibility") ?? "shared_with_client",
    };
  } else {
    return NextResponse.json(
      { error: "File uploads require multipart/form-data. Metadata-only registration is disabled." },
      { status: 400 }
    );
  }

  if (!uploadedFile) {
    return NextResponse.json({ error: "A valid file is required." }, { status: 400 });
  }

  if (uploadedFile.size > MAX_PROJECT_FILE_BYTES) {
    return NextResponse.json({ error: `File upload exceeds the ${PROJECT_FILE_LIMIT_LABEL} limit.` }, { status: 413 });
  }
  const parsed = RegisterFileSchema.safeParse(parsedInput);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid file metadata" },
      { status: 400 }
    );
  }

  // Validate header bytes when supplied (e.g. %PDF / PNG / JPEG / WEBP / ZIP)
  if (parsed.data.headerBase64) {
    const headerBytes = Uint8Array.from(Buffer.from(parsed.data.headerBase64, "base64"));
    const check = validateUploadedFileHeader(
      parsed.data.mimeType,
      headerBytes,
      parsed.data.sizeBytes
    );
    if (!check.ok) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }
  } else if (parsed.data.mimeType === "image/svg+xml") {
    return NextResponse.json(
      { error: "SVG uploads are blocked for security reasons." },
      { status: 400 }
    );
  }

  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

    const { data: project } = await supabase
      .from("projects")
      .select("id, business_id")
      .eq("id", projectId)
      .single();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const storagePath = `${project.business_id}/${project.id}/${crypto.randomUUID()}-${safeName}`;
    if (!uploadedFile) {
      return NextResponse.json({ error: "Multipart file body is required." }, { status: 400 });
    }
    const header = new Uint8Array(await uploadedFile.slice(0, 32).arrayBuffer());
    const check = validateUploadedFileHeader(parsed.data.mimeType, header, parsed.data.sizeBytes);
    if (!check.ok) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }
    const { error: uploadErr } = await supabase.storage
      .from("project-files")
      .upload(storagePath, await uploadedFile.arrayBuffer(), {
        contentType: parsed.data.mimeType,
        upsert: false,
      });

    if (uploadErr) {
      return operationFailure("db", "projects.by_id.files", "Could not complete the database operation.", 400);
    }

    const isAgency = session.roles.some((r) => ["super_admin", "admin", "staff"].includes(r));
    const visibility = isAgency ? parsed.data.visibility : "shared_with_client";

    const { data: fileRow, error: dbErr } = await supabase
      .from("project_files")
      .insert({
        project_id: project.id,
        uploaded_by: session.user.id,
        file_name: safeName,
        storage_path: storagePath,
        mime_type: parsed.data.mimeType,
        size_bytes: parsed.data.sizeBytes,
        visibility,
        // Bytes were uploaded successfully and their signature was validated above.
        upload_status: "verified",
      })
      .select("*")
      .single();

    if (dbErr) {
      await supabase.storage.from("project-files").remove([storagePath]);
      return operationFailure("db", "projects.by_id.files", "Could not complete the database operation.", 400);
    }
    return NextResponse.json({ ok: true, file: fileRow }, { status: 201 });
  }

  const store = getLocalStore();
  const project = store.projects.find((p) => p.id === projectId);
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const memberIds = store.projectMembers
    .filter((pm) => pm.projectId === project.id)
    .map((pm) => pm.userId);
  const isStaffAllowed = canAccessProjectAsStaff(
    session.user.id,
    session.roles,
    project.managerId,
    memberIds
  );
  const isClientOwnerOrManager = session.businessMemberships.some(
    (bm) => bm.businessId === project.businessId && bm.memberRole !== "viewer"
  );

  if (!isStaffAllowed && !isClientOwnerOrManager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const isAgency = session.roles.some((r) => ["super_admin", "admin", "staff"].includes(r));
  const visibility = isAgency ? parsed.data.visibility : "shared_with_client";
  let diskPath: string | undefined;

  if (uploadedFile) {
    const header = new Uint8Array(await uploadedFile.slice(0, 32).arrayBuffer());
    const check = validateUploadedFileHeader(
      parsed.data.mimeType,
      header,
      parsed.data.sizeBytes
    );
    if (!check.ok) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }
  } else if (parsed.data.mimeType === "image/svg+xml") {
    return NextResponse.json({ error: "SVG uploads are blocked." }, { status: 400 });
  }

  const fileRecord = {
    id: `pf-${crypto.randomUUID().slice(0, 8)}`,
    projectId: project.id,
    uploadedBy: session.user.id,
    fileName: safeName,
    storagePath: `${project.businessId}/${project.id}/${crypto.randomUUID()}-${safeName}`,
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
    visibility,
    uploadStatus: "verified" as const,
    createdAt: new Date().toISOString(),
  };

  if (uploadedFile) {
    const storageRoot = path.join(process.cwd(), ".local-storage", "project-files");
    const projectDir = path.join(storageRoot, project.businessId, project.id);
    await mkdir(projectDir, { recursive: true });
    diskPath = path.join(projectDir, `${fileRecord.id}-${safeName}`);
    await writeFile(diskPath, Buffer.from(await uploadedFile.arrayBuffer()), {
      flag: "wx",
    });
    fileRecord.storagePath = diskPath;
  }

  store.projectFiles.unshift(fileRecord);
  appendAuditLog(
    session.user.id,
    session.roles[0],
    "project_file.uploaded",
    "project_file",
    fileRecord.id
  );

  return NextResponse.json({ ok: true, file: fileRecord }, { status: 201 });
}
