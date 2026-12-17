CREATE TABLE "EducationProgram" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "registryCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "normalizedTitle" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT,
    "format" TEXT,
    "duration" TEXT,
    "enrollmentTerms" TEXT,
    "proposedPriceRub" INTEGER CHECK ("proposedPriceRub" >= 0),
    "courseId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EducationProgram_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "EducationProgram_registryCode_key" ON "EducationProgram"("registryCode");
CREATE UNIQUE INDEX "EducationProgram_normalizedTitle_key" ON "EducationProgram"("normalizedTitle");
CREATE UNIQUE INDEX "EducationProgram_courseId_key" ON "EducationProgram"("courseId");
