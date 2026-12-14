-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('VIEWER', 'SUPPLIER', 'REVIEWER', 'COORDINATOR', 'ADMIN', 'AUDITOR');

-- CreateEnum
CREATE TYPE "EvidenceStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUESTED', 'ACCEPTED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "Project" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "deployment" TEXT NOT NULL,
    "designLabel" TEXT NOT NULL DEFAULT 'Xe-100 (illustrative)',
    "demo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "supplierId" UUID,
    "role" "Role" NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("projectId","userId")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Template" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "definition" JSONB NOT NULL,

    CONSTRAINT "Template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Passport" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "supplierId" UUID,
    "parentId" UUID,
    "templateId" UUID NOT NULL,
    "equivalentId" UUID,
    "code" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "serial" TEXT,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "referenceRevision" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "manufactureDate" TIMESTAMP(3),
    "custodian" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Passport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Requirement" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "mandatory" BOOLEAN NOT NULL DEFAULT true,
    "applicability" TEXT NOT NULL DEFAULT 'APPLICABLE',
    "dueAt" TIMESTAMP(3),

    CONSTRAINT "Requirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FileObject" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB NOT NULL,

    CONSTRAINT "FileObject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Submission" (
    "id" UUID NOT NULL,
    "requirementId" UUID NOT NULL,
    "fileId" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "status" "EvidenceStatus" NOT NULL,
    "authorId" UUID NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decision" (
    "id" UUID NOT NULL,
    "submissionId" UUID NOT NULL,
    "reviewerId" UUID NOT NULL,
    "outcome" "EvidenceStatus" NOT NULL,
    "rationale" TEXT NOT NULL,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Record" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Revision" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "recordId" UUID NOT NULL,
    "fileId" UUID,
    "version" INTEGER NOT NULL,
    "effectiveAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" UUID NOT NULL,
    "payload" JSONB NOT NULL,
    "tombstone" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Revision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenealogyNode" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "GenealogyNode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenealogyEdge" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "fromId" UUID NOT NULL,
    "toId" UUID NOT NULL,
    "relation" TEXT NOT NULL,
    "organisation" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "sourceRevision" TEXT NOT NULL,

    CONSTRAINT "GenealogyEdge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Handover" (
    "id" UUID NOT NULL,
    "passportId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "generatedBy" UUID NOT NULL,
    "manifest" JSONB NOT NULL,
    "sha256" TEXT NOT NULL,

    CONSTRAINT "Handover_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Audit" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "entityId" UUID NOT NULL,
    "passportId" UUID,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "correlationId" UUID NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_projectId_id_key" ON "Supplier"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_projectId_code_key" ON "Supplier"("projectId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Template_projectId_id_key" ON "Template"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Template_projectId_type_version_key" ON "Template"("projectId", "type", "version");

-- CreateIndex
CREATE INDEX "Passport_projectId_stage_idx" ON "Passport"("projectId", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "Passport_projectId_id_key" ON "Passport"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Passport_projectId_code_key" ON "Passport"("projectId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Passport_projectId_tag_key" ON "Passport"("projectId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "Requirement_passportId_code_key" ON "Requirement"("passportId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "FileObject_passportId_id_key" ON "FileObject"("passportId", "id");

-- CreateIndex
CREATE INDEX "Submission_status_idx" ON "Submission"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Submission_requirementId_revision_key" ON "Submission"("requirementId", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "Record_passportId_id_key" ON "Record"("passportId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Record_passportId_kind_reference_key" ON "Record"("passportId", "kind", "reference");

-- CreateIndex
CREATE INDEX "Revision_passportId_effectiveAt_recordedAt_idx" ON "Revision"("passportId", "effectiveAt", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Revision_recordId_version_key" ON "Revision"("recordId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "GenealogyNode_passportId_id_key" ON "GenealogyNode"("passportId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "GenealogyNode_passportId_reference_key" ON "GenealogyNode"("passportId", "reference");

-- CreateIndex
CREATE INDEX "GenealogyEdge_passportId_toId_idx" ON "GenealogyEdge"("passportId", "toId");

-- CreateIndex
CREATE UNIQUE INDEX "GenealogyEdge_passportId_fromId_toId_key" ON "GenealogyEdge"("passportId", "fromId", "toId");

-- CreateIndex
CREATE UNIQUE INDEX "Handover_passportId_version_key" ON "Handover"("passportId", "version");

-- CreateIndex
CREATE INDEX "Audit_projectId_timestamp_idx" ON "Audit"("projectId", "timestamp");

-- CreateIndex
CREATE INDEX "Audit_entityId_timestamp_idx" ON "Audit"("entityId", "timestamp");

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_projectId_supplierId_fkey" FOREIGN KEY ("projectId", "supplierId") REFERENCES "Supplier"("projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Template" ADD CONSTRAINT "Template_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_projectId_supplierId_fkey" FOREIGN KEY ("projectId", "supplierId") REFERENCES "Supplier"("projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_projectId_templateId_fkey" FOREIGN KEY ("projectId", "templateId") REFERENCES "Template"("projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_projectId_parentId_fkey" FOREIGN KEY ("projectId", "parentId") REFERENCES "Passport"("projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_equivalentId_fkey" FOREIGN KEY ("equivalentId") REFERENCES "Passport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileObject" ADD CONSTRAINT "FileObject_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "Requirement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "FileObject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Record" ADD CONSTRAINT "Record_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Revision" ADD CONSTRAINT "Revision_passportId_recordId_fkey" FOREIGN KEY ("passportId", "recordId") REFERENCES "Record"("passportId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Revision" ADD CONSTRAINT "Revision_passportId_fileId_fkey" FOREIGN KEY ("passportId", "fileId") REFERENCES "FileObject"("passportId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenealogyNode" ADD CONSTRAINT "GenealogyNode_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenealogyEdge" ADD CONSTRAINT "GenealogyEdge_passportId_fromId_fkey" FOREIGN KEY ("passportId", "fromId") REFERENCES "GenealogyNode"("passportId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenealogyEdge" ADD CONSTRAINT "GenealogyEdge_passportId_toId_fkey" FOREIGN KEY ("passportId", "toId") REFERENCES "GenealogyNode"("passportId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Handover" ADD CONSTRAINT "Handover_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audit" ADD CONSTRAINT "Audit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audit" ADD CONSTRAINT "Audit_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

